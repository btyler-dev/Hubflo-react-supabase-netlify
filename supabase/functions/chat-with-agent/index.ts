import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

// Import Sentry utilities
import {
  withSentry,
  captureMessage,
  addBreadcrumb,
} from "../_shared/sentry.ts";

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
import { errorResponse } from "../_shared/errorResponse.ts";

serve(
  withSentry("chat-with-agent", async (req) => {
    // Handle CORS preflight requests
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Add breadcrumb for function start
    addBreadcrumb("Chat with agent function started", "function_execution", {
      method: req.method,
      url: req.url,
    });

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
      } catch (e: unknown) {
        const error = e instanceof Error ? e : new Error(String(e));
        logger.error("Failed to parse request body:", "GENERAL", error);
        throw new Error("Invalid request format: " + error.message);
      }

      // Extract the required parameters from the payload
      const {
        agent,
        messages,
        conversationId,
        isPublic = false,
        behaviors = [],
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
          agent.organization_id,
        );
      }

      // Log vector store configuration for debugging
      if (vectorStoreIds.length > 0) {
        logger.info(
          `Agent ${agent.id} has access to ${vectorStoreIds.length} vector stores`,
          "RAG",
        );
        logger.debug("Vector store IDs:", "RAG", vectorStoreIds);
      } else {
        logger.debug(`No vector stores available for agent ${agent.id}`, "RAG");
      }

      // Build tools for OpenAI with all available vector stores
      const tools = buildTools(agent, vectorStoreIds);

      // Build OpenAI input array with all context and messages
      const input = await buildOpenAIInput(
        agent,
        agentChatUser,
        formFields,
        behaviors,
        lastUserMessage,
        messages,
        isPublic,
      );

      // Call OpenAI API
      const model = "gpt-4.1";
      const data = await callOpenAI(
        openAIApiKey,
        model,
        input,
        tools,
        previousResponseId,
        lastUserMessage,
        agent,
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
        agent,
      );

      // Add any additional content from function processing
      finalResponseContent += additionalContent;

      // Process web search if used
      const webSearchCall = data.output?.find(
        (item: any) => item.type === "web_search_call",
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
        JSON.stringify(responsePayload),
      );

      return new Response(JSON.stringify(responsePayload), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (error: unknown) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));
      logger.error("Error in chat-with-agent function:", "GENERAL", errorObj);
      return errorResponse({
        fileName: "chat-with-agent/index.ts",
        functionName: "handler",
        status: 500,
        details: errorObj,
      });
    }
  }),
);
