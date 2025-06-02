/**
 * OpenAI service for API communication
 */
import * as logger from "./logger.ts";
import {
  Agent,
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
 * Build tools/functions for OpenAI using the new Responses API file search pattern
 */
export function buildTools(agent: Agent, vectorStoreIds: string[]): any[] {
  const tools: any[] = [];

  // Check if scheduling is enabled for this agent
  const schedulingEnabled =
    typeof agent.skills_scheduling === "object" &&
    agent.skills_scheduling !== null &&
    (agent.skills_scheduling as any).enabled === true;

  // COMMENTED OUT: Moving from function calling to direct tag instructions
  // Add scheduling tool only if it's enabled
  /*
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
  */

  // Check if file search is enabled for this agent
  // Default to enabled if vector stores are available, unless explicitly disabled
  const fileSearchSettings = agent.allow_file_search;
  let isFileSearchEnabled = false;
  
  if (vectorStoreIds.length > 0) {
    // If vector stores are available, default to enabled
    if (!fileSearchSettings) {
      // No setting = default to enabled when vector stores are available
      isFileSearchEnabled = true;
      logger.debug(`File search defaulting to enabled for agent ${agent.id} (vector stores available, no explicit setting)`, "RAG");
    } else if (typeof fileSearchSettings === "object") {
      // Explicit setting object
      isFileSearchEnabled = fileSearchSettings.enabled !== false; // Default true unless explicitly false
      logger.debug(`File search explicitly ${isFileSearchEnabled ? 'enabled' : 'disabled'} for agent ${agent.id}`, "RAG");
    } else if (typeof fileSearchSettings === "boolean") {
      // Direct boolean setting
      isFileSearchEnabled = fileSearchSettings;
      logger.debug(`File search ${isFileSearchEnabled ? 'enabled' : 'disabled'} for agent ${agent.id} (boolean setting)`, "RAG");
    } else {
      // Default to enabled for any other case when vector stores are available
      isFileSearchEnabled = true;
      logger.debug(`File search defaulting to enabled for agent ${agent.id} (vector stores available, unknown setting format)`, "RAG");
    }
  } else {
    // No vector stores available, file search cannot work
    isFileSearchEnabled = false;
    logger.debug(`File search disabled for agent ${agent.id} (no vector stores available)`, "RAG");
  }

  // Add file_search tool using new Responses API pattern if enabled and vector stores available
  if (isFileSearchEnabled && vectorStoreIds.length > 0) {
    const fileSearchTool: any = {
      type: "file_search",
      vector_store_ids: vectorStoreIds,
      max_num_results: 8, // Optimized for cost and performance (2-10 recommended)
    };

    tools.push(fileSearchTool);

    logger.info(
      `Added file_search capability for agent ${agent.id} with ${vectorStoreIds.length} vector stores`,
      "RAG"
    );
    logger.info(
      `Vector store IDs: ${vectorStoreIds.join(", ")}`,
      "RAG"
    );
    logger.info(
      `File search configured with max_num_results: ${fileSearchTool.max_num_results}`,
      "RAG"
    );
    
    // Log the complete file search tool configuration
    logger.debug("File search tool configuration:", "RAG", JSON.stringify(fileSearchTool, null, 2));
  } else if (isFileSearchEnabled && vectorStoreIds.length === 0) {
    logger.warn(
      `File search enabled for agent ${agent.id} but no vector stores available`,
      "RAG"
    );
  } else if (!isFileSearchEnabled) {
    logger.debug(
      `File search disabled for agent ${agent.id}`,
      "RAG"
    );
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
 * Call OpenAI API with structured request using Responses API
 */
export async function callOpenAI(
  openAIApiKey: string,
  model: string,
  input: Array<Record<string, unknown>>,
  tools: any[],
  previousResponseId: string | null = null,
  lastUserMessage: { content: string } | null = null,
  agent?: Agent
): Promise<any> {
  // Validate and use agent's ai_temperature if available, otherwise default to 0.15
  let temperature = 0.15; // Default fallback
  let temperatureSource = "default";
  
  // Debug logging to see what we're actually getting
  if (agent) {
    logger.debug(`Agent ID: ${agent.id}, ai_temperature value: ${agent.ai_temperature}, type: ${typeof agent.ai_temperature}`, "API");
  }
  
  if (agent?.ai_temperature !== undefined && agent?.ai_temperature !== null) {
    if (typeof agent.ai_temperature === "number" && agent.ai_temperature >= 0 && agent.ai_temperature <= 2) {
      temperature = agent.ai_temperature;
      temperatureSource = "agent settings";
    } else {
      logger.warn(
        `Invalid ai_temperature value: ${agent.ai_temperature}. Must be between 0.0 and 2.0. Using default 0.15`,
        "API"
      );
    }
  }
  
  logger.info(
    `Using temperature: ${temperature} (from ${temperatureSource})`,
    "API"
  );
  
  // Build request body for OpenAI Responses API
  const openAIRequestBody: Record<string, unknown> = {
    model,
    input,
    tools,
    tool_choice: "auto", // Let OpenAI decide when to use file search
    temperature,
  };

  // Check if file search tool is available
  const hasFileSearch = tools.some((tool) => tool.type === "file_search");
  
  // Add include parameter to get search results for debugging if file search is available
  if (hasFileSearch) {
    openAIRequestBody.include = ["output[*].file_search_call.search_results"];
    logger.info("Added include parameter to get file search results for debugging", "RAG");
  }

  // Force file search for knowledge-heavy queries if file search is available
  if (hasFileSearch && lastUserMessage) {
    // Check if the user message seems to be asking for specific information
    const knowledgeKeywords = [
      "what",
      "how",
      "explain",
      "tell me about",
      "information",
      "details",
      "policy",
      "procedure",
      "document",
      "guide",
      "manual",
      "specification",
    ];

    const messageContent = lastUserMessage.content.toLowerCase();
    const seemsLikeKnowledgeQuery = knowledgeKeywords.some((keyword) =>
      messageContent.includes(keyword)
    );

    if (seemsLikeKnowledgeQuery) {
      openAIRequestBody.tool_choice = "required";
      logger.info("Forcing file search for knowledge-heavy query", "RAG");
    }
    
    logger.info(`User message: "${messageContent}"`, "RAG");
    logger.info(`Seems like knowledge query: ${seemsLikeKnowledgeQuery}`, "RAG");
  }

  // Always add the user message if it exists
  if (lastUserMessage) {
    (openAIRequestBody.input as Array<Record<string, unknown>>).push({
      type: "message",
      role: "user",
      content: lastUserMessage.content,
    });
  }

  // Handle previous response ID separately for conversation continuity
  if (previousResponseId && previousResponseId.startsWith("resp_")) {
    openAIRequestBody.previous_response_id = previousResponseId;
  }

  logger.info(
    `Calling OpenAI Responses API with ${input.length} input messages`,
    "API"
  );
  logger.debug("Tools configured:", "API", tools.map((t) => t.type).join(", "));
  
  // Log detailed tool configuration for debugging
  tools.forEach((tool, index) => {
    logger.debug(`Tool ${index + 1}:`, "API", JSON.stringify(tool, null, 2));
  });
  
  // Log request body structure (without sensitive data)
  logger.debug("Request body structure:", "API", {
    model: openAIRequestBody.model,
    inputLength: (openAIRequestBody.input as Array<any>).length,
    toolsCount: (openAIRequestBody.tools as Array<any>).length,
    toolChoice: openAIRequestBody.tool_choice,
    temperature: openAIRequestBody.temperature,
    hasInclude: !!openAIRequestBody.include,
    includeParams: openAIRequestBody.include
  });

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

    // Handle 403 errors gracefully (file search not enabled)
    if (response.status === 403) {
      logger.warn("File search may not be enabled in OpenAI dashboard", "RAG");
      throw new Error(
        "File search capability not available. Please enable File Search in your OpenAI dashboard under Settings → Beta features."
      );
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

      // Log file search usage if present
      const fileSearchCall = data.output.find(
        (item: any) => item.type === "file_search_call"
      );
      if (fileSearchCall) {
        logger.info("File search was used in this response", "RAG");
        
        // Log search query details
        if (fileSearchCall.query) {
          logger.info(`File search query: "${fileSearchCall.query}"`, "RAG");
        }
        
        // Log search results if available
        if (fileSearchCall.search_results) {
          logger.info(`File search returned ${fileSearchCall.search_results.length} results`, "RAG");
          fileSearchCall.search_results.forEach((result: any, index: number) => {
            logger.debug(`Search result ${index + 1}:`, "RAG", {
              file_id: result.file_id,
              filename: result.filename,
              score: result.score,
              content_preview: result.content ? result.content.substring(0, 100) + "..." : "No content"
            });
          });
        } else {
          logger.warn("File search was called but no search_results found in response", "RAG");
        }
      } else {
        // Check if file search tool was available but not used
        const hasFileSearchTool = tools.some((tool) => tool.type === "file_search");
        if (hasFileSearchTool) {
          logger.warn("File search tool was available but not used by the AI", "RAG");
        }
      }
    }

    return data;
  } catch (e: unknown) {
    const error = e instanceof Error ? e : new Error(String(e));
    logger.error("Failed to parse OpenAI response:", "API", error);
    throw new Error("Failed to parse OpenAI response: " + error.message);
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

      // Extract and format citations from the new Responses API format
      if (textPart.annotations && textPart.annotations.length > 0) {
        const citations = extractCitations(textPart.annotations);
        if (citations.length > 0) {
          finalResponseContent += "\n\n" + formatCitations(citations);
          logger.info(`Added ${citations.length} citations to response`, "RAG");
        }
      }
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
 * Extract citations from Responses API annotations
 */
export function extractCitations(
  annotations: any[]
): Array<{ file_id: string; text: string }> {
  const citations: Array<{ file_id: string; text: string }> = [];

  for (const annotation of annotations) {
    if (annotation.type === "file_citation") {
      citations.push({
        file_id: annotation.file_id,
        text: annotation.text || "Referenced content",
      });
      logger.debug(`Found citation for file: ${annotation.file_id}`, "RAG");
    }
  }

  return citations;
}

/**
 * Format citations for display
 */
export function formatCitations(
  citations: Array<{ file_id: string; text: string }>
): string {
  if (citations.length === 0) return "";

  const citationText = citations.length === 1 ? "Source:" : "Sources:";
  const formattedCitations = citations
    .map((citation, index) => {
      return `[${index + 1}] ${citation.text} (File: ${citation.file_id})`;
    })
    .join("\n");

  return `**${citationText}**\n${formattedCitations}`;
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
