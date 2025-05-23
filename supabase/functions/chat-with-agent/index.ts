import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

// Import types
import { RequestBody, ChatResponse } from "@/types.ts";

// Import utilities
import {
  corsHeaders,
  findLatestUserMessage,
  extractUsageStats,
  createErrorResponse,
} from "@/utils.ts";

// Import services
import * as logger from "@/logger.ts";
import { formatUserInformation } from "@/user-formatter.ts";
import { buildOpenAIInput } from "@/message-builder.ts";
import { fetchFormFields } from "@/form-service.ts";
import { getAvailableVectorStores } from "@/vector-service.ts";
import {
  buildTools,
  callOpenAI,
  extractTextContent,
  checkForCalendlyLinks,
} from "@/openai-service.ts";
import {
  extractFunctionCalls,
  processFunctionCalls,
  processWebSearch,
  detectSchedulingRequest,
} from "@/tool-handler.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify API key is available
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAIApiKey) {
      logger.error("Missing OpenAI API key in environment variables");
      throw new Error("OpenAI API key is not configured");
    }

    // Parse request body
    let requestBody: RequestBody;
    try {
      requestBody = await req.json();
    } catch (e) {
      logger.error("Failed to parse request body:", "GENERAL", e);
      throw new Error("Invalid request format: " + e.message);
    }

    // Extract the required parameters from the payload
    const {
      agent,
      messages,
      conversationId,
      isPublic = false,
      rules = [],
      knowledgeItems = [],
      previousResponseId = null,
      agentChatUser = null,
    } = requestBody;

    // Validate required parameters
    if (!agent || !agent.id || !messages || !messages.length) {
      logger.error("Missing required parameters:", "GENERAL", {
        agent_id: agent?.id,
        messages_provided: !!messages && messages.length > 0,
      });
      throw new Error("Missing required parameters: agent or messages");
    }

    // Find the latest user message
    const lastUserMessage = findLatestUserMessage(messages);
    if (!lastUserMessage) {
      throw new Error("No user message found in the conversation");
    }

    // Check if user is attempting to schedule when it's not available
    detectSchedulingRequest(lastUserMessage, agent);

    // Fetch form fields if Supabase credentials are available
    const formFields = await fetchFormFields(agent.id);

    // Get available vector stores for this agent (both agent-specific and organization-level)
    let vectorStoreIds: string[] = [];
    if (agent.organization_id) {
      vectorStoreIds = await getAvailableVectorStores(
        agent.id,
        agent.organization_id
      );
    }

    // Use the first available vector store for backward compatibility
    const primaryVectorStoreId =
      vectorStoreIds.length > 0 ? vectorStoreIds[0] : null;

    // Build tools for OpenAI
    const tools = buildTools(agent, primaryVectorStoreId);

    // Build OpenAI input array with all context and messages
    const input = buildOpenAIInput(
      agent,
      agentChatUser,
      formFields,
      rules,
      knowledgeItems,
      lastUserMessage,
      messages
    );

    // Call OpenAI API
    const model = "gpt-4.1-mini-2025-04-14";
    const data = await callOpenAI(
      openAIApiKey,
      model,
      input,
      tools,
      previousResponseId,
      lastUserMessage
    );

    // Extract and process text content from response
    let finalResponseContent = extractTextContent(data, agent);

    // Check if response contains Calendly links in text
    checkForCalendlyLinks(finalResponseContent);

    // Process function calls and web search
    const allFunctionCalls = extractFunctionCalls(data);
    const responseId = data.id || null;

    const { additionalContent, calendlyInfo } = processFunctionCalls(
      allFunctionCalls,
      responseId,
      agent
    );

    // Add any additional content from function processing
    finalResponseContent += additionalContent;

    // Process web search if used
    const webSearchCall = data.output?.find(
      (item: any) => item.type === "web_search_call"
    );
    processWebSearch(webSearchCall);

    // Extract usage statistics
    const usage = extractUsageStats(data);

    // Build and return response
    const responsePayload: ChatResponse = {
      response: finalResponseContent,
      conversation_id: conversationId,
      responseId,
      calendly: calendlyInfo,
      usage,
      conversationState: "open",
    };

    logger.debug(
      "Response payload to frontend:",
      "GENERAL",
      JSON.stringify(responsePayload)
    );

    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    logger.error("Error in chat-with-agent function:", "GENERAL", error);
    return createErrorResponse(error);
  }
});
