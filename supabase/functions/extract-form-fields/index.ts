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

    // 🎯 NEW: Call notifications-post-chat-completion now that all extraction is complete
    // This ensures emails/webhooks contain all extracted data and the conversation summary
    try {
      logger.info(
        "Extraction completed successfully, triggering notifications",
        "NOTIFICATION"
      );

      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

      if (supabaseUrl && supabaseKey) {
        const notificationResponse = await fetch(
          `${supabaseUrl}/functions/v1/notifications-post-chat-completion`,
          {
            method: "POST",
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${supabaseKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ conversationId }),
          }
        );

        if (!notificationResponse.ok) {
          const errorText = await notificationResponse.text();
          logger.warn(
            `Failed to send notifications for conversation ${conversationId}: ${errorText}`,
            "NOTIFICATION"
          );
        } else {
          logger.info(
            "Notifications sent successfully",
            "NOTIFICATION"
          );
        }
      } else {
        logger.warn(
          "Missing Supabase credentials, skipping notifications",
          "NOTIFICATION"
        );
      }
    } catch (error) {
      logger.error(
        "Error calling notifications-post-chat-completion:",
        "NOTIFICATION",
        error
      );
      // Don't fail the extraction if notifications fail
    }

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    logger.error("Error in extract-form-fields function:", "GENERAL", error);
    return createErrorResponse(error);
  }
});
