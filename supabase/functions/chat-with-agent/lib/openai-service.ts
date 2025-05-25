/**
 * OpenAI service for API communication
 */
import * as logger from "./logger.ts";
import {
  Agent,
  Rule,
  KnowledgeItem,
  FormField,
  WebSearchSettings,
  AgentLink,
} from "./types.ts";

/**
 * Determines if web search is enabled for an agent
 */
export function isWebSearchEnabled(allowWebSearch: any): boolean {
  if (!allowWebSearch) return false;

  // Legacy string format
  if (typeof allowWebSearch === "string") {
    return allowWebSearch === "enabled";
  }

  // New object format
  return (
    allowWebSearch.google_search ||
    allowWebSearch.company_website ||
    (allowWebSearch.links && allowWebSearch.links.length > 0) ||
    (allowWebSearch.selected_links && allowWebSearch.selected_links.length > 0)
  );
}

/**
 * Build tools/functions for OpenAI
 */
export function buildTools(agent: Agent, vectorStoreId: string | null): any[] {
  const tools: any[] = [];

  // Check if scheduling is enabled for this agent
  const schedulingEnabled =
    typeof agent.skills_scheduling === "object" &&
    agent.skills_scheduling !== null &&
    (agent.skills_scheduling as any).enabled === true;

  // Add scheduling tool only if it's enabled
  if (schedulingEnabled) {
    tools.push({
      type: "function",
      name: "Trigger_calendly",
      description:
        "When user requests to book a call, appointment or other. use this to Display a scheduling button to allow the user to book a call or appointment. Include also a message to tell the user to click on the button to book. (+ add user custom instructions)",
      parameters: {
        type: "object",
        properties: {
          button_text: {
            type: "string",
            description:
              "The text to display on the scheduling button (e.g., 'Schedule a call', 'Book an appointment')",
          },
        },
        required: ["button_text"],
      },
    });

    // Add scheduling instructions from agent settings if available
    if (agent.skills_scheduling?.instructions) {
      const lastTool = tools[tools.length - 1];
      lastTool.description += `\n\nSpecific scheduling instructions: ${agent.skills_scheduling.instructions}`;
    }
  }

  // Check if file search is enabled for this agent
  const fileSearchSettings = agent.allow_file_search;
  const isFileSearchEnabled =
    fileSearchSettings &&
    typeof fileSearchSettings === "object" &&
    fileSearchSettings.enabled === true;

  // Add built-in file_search tool if file search is enabled or if legacy vector store ID was found
  if (isFileSearchEnabled || vectorStoreId) {
    const vectorStoreIds: string[] = [];

    if (vectorStoreId) {
      vectorStoreIds.push(vectorStoreId);
    }

    if (vectorStoreIds.length > 0) {
      tools.push({
        type: "file_search",
        vector_store_ids: vectorStoreIds,
      });

      logger.info(
        `Added file_search capability for agent ${agent.id} with vector stores: ${vectorStoreIds.join(", ")}`,
        "RAG"
      );
    }
  }

  // Check if web search is enabled for this agent
  if (isWebSearchEnabled(agent.allow_web_search)) {
    // Add the web-search tool based on OpenAI documentation
    logger.info(`Enabling web search for agent ${agent.id}`, "WEB");
    tools.push({
      type: "web_search_preview",
      search_context_size: "medium", // Available options: high, medium, low
    });
  }

  return tools;
}

/**
 * Call OpenAI API with structured request
 */
export async function callOpenAI(
  openAIApiKey: string,
  model: string,
  input: Array<Record<string, unknown>>,
  tools: any[],
  previousResponseId: string | null = null,
  lastUserMessage: { content: string } | null = null
): Promise<any> {
  // Build request body for OpenAI Responses API
  const openAIRequestBody: Record<string, unknown> = {
    model,
    input,
    tools,
    tool_choice: "auto",
    temperature: 0.35,
  };

  // If using previous response ID, add it and only send the latest user message
  if (
    previousResponseId &&
    previousResponseId.startsWith("resp_") &&
    lastUserMessage
  ) {
    openAIRequestBody.previous_response_id = previousResponseId;
    // Just add the latest user message when using previous_response_id
    openAIRequestBody.input.push({
      type: "message",
      role: "user",
      content: lastUserMessage.content,
    });
  }

  logger.info(`Calling OpenAI API with ${input.length} input messages`, "API");

  // Call OpenAI Responses API
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAIApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(openAIRequestBody),
  });

  // Check for HTTP errors in OpenAI response
  if (!response.ok) {
    const errorText = await response.text();
    logger.error(
      "OpenAI API HTTP error:",
      "API",
      `${response.status} ${response.statusText}`
    );
    logger.error("OpenAI API error response:", "API", errorText);

    let errorData;
    try {
      errorData = JSON.parse(errorText);
      logger.error("Parsed OpenAI error:", "API", errorData);
    } catch (e) {
      logger.error("Could not parse OpenAI error as JSON", "API");
    }

    throw new Error(
      `OpenAI API error (${response.status}): ${
        errorData?.error?.message || response.statusText || "Unknown error"
      }`
    );
  }

  try {
    const data = await response.json();
    logger.info("OpenAI API response received successfully", "API");
    logger.debug("Response ID:", "API", data.id);
    logger.debug("Has output array:", "API", !!data.output);

    if (data.output) {
      logger.debug("Output array length:", "API", data.output.length);
      logger.debug(
        "Output types:",
        "API",
        data.output.map((item: any) => item.type).join(", ")
      );
    }

    return data;
  } catch (e) {
    logger.error("Failed to parse OpenAI response:", "API", e);
    throw new Error("Failed to parse OpenAI response: " + e.message);
  }
}

/**
 * Extract text content from OpenAI API response
 */
export function extractTextContent(data: any, agent?: Agent): string {
  let finalResponseContent = "";

  const assistantMessage = data.output?.find(
    (item: any) => item.type === "message" && item.role === "assistant"
  );

  if (assistantMessage) {
    const textPart = assistantMessage.content?.find(
      (c: any) => c.type === "output_text"
    );

    if (textPart?.text) {
      finalResponseContent = textPart.text;
      logger.debug("Found text content in assistant message", "API");
      logger.debug(
        "Text content excerpt:",
        "API",
        finalResponseContent.substring(0, 100) + "..."
      );
    } else {
      logger.debug("No text content found in assistant message", "API");
    }
  }

  // If the model only returned function calls with no text, add a short intro
  if (!finalResponseContent.trim()) {
    finalResponseContent = "Sure! Here's an option you can choose:";
  }

  // Clean up any scheduling widget tags if scheduling is disabled
  if (agent) {
    const schedulingEnabled =
      typeof agent.skills_scheduling === "object" &&
      agent.skills_scheduling !== null &&
      (agent.skills_scheduling as any).enabled === true;

    if (!schedulingEnabled) {
      // Remove any scheduling widget tags that might have been generated
      finalResponseContent = finalResponseContent.replace(
        /<scheduling-widget>.*?<\/scheduling-widget>/g,
        ""
      );
      finalResponseContent = finalResponseContent.replace(
        /<scheduling-widget>.*?/g,
        ""
      );

      // Check if we inadvertently removed content
      if (finalResponseContent.trim() === "") {
        finalResponseContent = "I'll do my best to help you with your request.";
      }

      logger.info(
        "Removed scheduling widget tags from response for agent without scheduling capability",
        "CAL"
      );
    }
  }

  return finalResponseContent;
}

/**
 * Check if the response contains any Calendly links in text
 */
export function checkForCalendlyLinks(responseString: string): void {
  if (responseString.includes("calendly.com")) {
    logger.warn(
      "Found Calendly link in text response (not from function call)",
      "CAL"
    );
    const calMatch = responseString.match(/https:\/\/calendly\.com\/[^\s"')]+/);
    if (calMatch) {
      logger.warn("Calendly URL in response:", "CAL", calMatch[0]);
    }
  }
}
