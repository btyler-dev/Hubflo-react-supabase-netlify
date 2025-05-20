import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

// Import types
import { RequestBody, ExtractResponse } from "@/types.ts";

// Import utilities and services
import {
  corsHeaders,
  formatConversation,
  createErrorResponse,
  validateCredentials,
} from "@/utils.ts";

import * as logger from "@/logger.ts";
import {
  getAgentIdFromConversation,
  getFormFields,
  getConversationMessages,
  updateConversationSummary,
} from "@/database.ts";

import {
  extractFormFields,
  generateConversationSummary,
} from "@/openai-service.ts";

import {
  processExtractedFields,
  processDiscoveredValues,
} from "@/field-processor.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate required credentials
    validateCredentials();

    // Parse request body
    const { conversationId, agentId }: RequestBody = await req.json();

    logger.info(
      `Starting extraction process for conversation: ${conversationId}, agent: ${
        agentId || "not provided"
      }`
    );

    if (!conversationId) {
      throw new Error("Missing conversation ID");
    }

    // Get agent ID if not provided
    let targetAgentId = agentId;
    if (!targetAgentId) {
      logger.info(
        "No agent ID provided, fetching from conversation",
        "GENERAL"
      );
      targetAgentId = await getAgentIdFromConversation(conversationId);
    }

    // Fetch form fields
    const formFields = await getFormFields(targetAgentId);

    // If no form fields defined, log and proceed with summary generation only
    if (formFields.length === 0) {
      logger.info(
        "No form fields defined for this agent, skipping extraction",
        "FIELD"
      );
    }

    // Fetch conversation messages
    const messages = await getConversationMessages(conversationId);

    // Format messages for OpenAI
    const formattedConversation = formatConversation(messages);

    // Initialize variables for extraction results
    let extractedFields = {};
    let fieldValues = [];
    let discoveredValues = {};

    // Only process form fields if there are any defined
    if (formFields.length > 0) {
      // Extract form fields using OpenAI
      extractedFields = await extractFormFields(
        formattedConversation,
        formFields
      );

      // Process and save extracted field values
      fieldValues = await processExtractedFields(
        conversationId,
        formFields,
        extractedFields
      );

      // Extract and process discovered values (if any)
      if ("discovered_values" in extractedFields) {
        discoveredValues = extractedFields.discovered_values as Record<
          string,
          string
        >;
        await processDiscoveredValues(conversationId, discoveredValues);

        // Remove discovered_values to avoid confusion in the main object
        delete extractedFields.discovered_values;
      }
    }

    // Generate and save conversation summary
    const conversationSummary = await generateConversationSummary(
      formattedConversation
    );
    await updateConversationSummary(conversationId, conversationSummary);

    // Log completion and prepare response
    logger.info("Function completed successfully", "GENERAL", {
      extractedFieldsCount: Object.keys(extractedFields).length,
      storedValuesCount: fieldValues.length,
      summaryLength: conversationSummary?.length || 0,
    });

    // Build and return response
    const response: ExtractResponse = {
      success: true,
      extractedFields,
      storedValues: fieldValues,
      summary: conversationSummary,
      discoveredValues,
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    logger.error("Error in extract-form-fields function:", "GENERAL", error);
    return createErrorResponse(error);
  }
});
