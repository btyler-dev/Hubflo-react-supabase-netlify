import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import * as logger from "./lib/logger.ts";
import {
  getAgentIdFromConversation,
  getConversationMessages,
  getFormFields,
  saveFieldValue,
} from "./lib/database.ts";
import { extractFormFields } from "./lib/form-extraction.ts";
import { analyzeConversation } from "./lib/conversation-analysis.ts";
import { updateConversationData } from "./lib/database-operations.ts";
import { sendNotifications } from "./lib/notifications.ts";
import { errorResponse } from "../_shared/errorResponse.ts";
/**
 * Main handler for extract-form-fields function
 * Now includes both form field extraction and conversation analytics
 */ async function handler(req) {
  const startTime = Date.now();
  let parsedBody = null;
  try {
    // Parse request
    if (req.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405,
      });
    }
    parsedBody = await req.json();
    const { conversationId } = parsedBody;
    if (!conversationId) {
      logger.error("Missing conversationId in request", "REQUEST");
      return new Response(
        JSON.stringify({
          error: "conversationId is required",
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
    }
    logger.info("Starting complete extraction process", "MAIN", {
      conversationId,
    });
    // Step 1: Get agent ID from conversation
    const agentId = await getAgentIdFromConversation(conversationId);
    logger.info("Retrieved agent ID", "MAIN", {
      agentId,
    });
    // Validate agentId exists
    if (!agentId) {
      logger.error("No agent found for conversation", "MAIN", {
        conversationId,
      });
      return new Response(
        JSON.stringify({
          error: "Conversation not found or has no associated agent",
        }),
        {
          status: 404,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
    }
    // Step 2: Get raw messages and form fields in parallel
    const [rawMessages, formFields] = await Promise.all([
      getConversationMessages(conversationId),
      getFormFields(agentId),
    ]);
    logger.info("Retrieved conversation data", "MAIN", {
      messagesCount: rawMessages.length,
      formFieldsCount: formFields.length,
    });
    // Step 3: Format messages for AI analysis (inline)
    const formattedMessages = rawMessages.map((msg) => ({
      role: msg.sender_type === "user" ? "user" : "assistant",
      content: msg.content,
    }));
    logger.info("Formatted messages for analysis", "MAIN", {
      formattedCount: formattedMessages.length,
    });
    // Step 4: Extract form fields and analyze conversation in parallel
    const [formResult, analysisResult] = await Promise.all([
      extractFormFields(formattedMessages, formFields),
      analyzeConversation(formattedMessages),
    ]);
    logger.info("Completed extractions", "MAIN", {
      formSuccess: formResult.success,
      analysisSuccess: analysisResult.success,
      extractedFieldsCount: Object.keys(formResult.extractedFields).length,
      priority: analysisResult.analytics.priority,
      sentiment: analysisResult.analytics.sentiment,
    });
    // Step 5: Save extracted form field values to database
    let savedFieldsCount = 0;
    if (
      formResult.success &&
      Object.keys(formResult.extractedFields).length > 0
    ) {
      logger.info("Saving extracted form field values to database", "MAIN", {
        fieldsToSave: Object.keys(formResult.extractedFields).length,
      });
      for (const [fieldId, value] of Object.entries(
        formResult.extractedFields,
      )) {
        if (value !== null && value !== undefined && value !== "") {
          try {
            const savedValue = await saveFieldValue(
              conversationId,
              fieldId,
              String(value),
            );
            if (savedValue) {
              savedFieldsCount++;
              logger.info(`Saved field value for field ${fieldId}`, "MAIN");
            } else {
              logger.error(
                `Failed to save field value for field ${fieldId}`,
                "MAIN",
              );
            }
          } catch (error) {
            logger.error(
              `Error saving field value for field ${fieldId}`,
              "MAIN",
              error,
            );
          }
        } else {
          logger.info(`Skipping empty value for field ${fieldId}`, "MAIN");
        }
      }
      logger.info("Completed saving form field values", "MAIN", {
        totalExtracted: Object.keys(formResult.extractedFields).length,
        savedToDatabase: savedFieldsCount,
      });
    }
    // Step 6: Update conversation with analytics data
    try {
      await updateConversationData(conversationId, {
        formFields: formResult,
        conversationAnalysis: analysisResult,
      });
      logger.info("Database updated successfully", "MAIN");
    } catch (dbError) {
      logger.error("Database update failed, but continuing", "MAIN", dbError);
      // Continue with notifications even if database update fails
    }
    // Step 7: Send notifications (always attempt, regardless of extraction success)
    try {
      await sendNotifications(conversationId);
      logger.info("Notifications sent successfully", "MAIN");
    } catch (notificationError) {
      logger.error(
        "Notification failed, but extraction completed",
        "MAIN",
        notificationError,
      );
      // Don't fail the whole process if notifications fail
    }
    // Step 8: Build and return response
    const response = {
      success: true,
      extractedFields: formResult.extractedFields,
      storedValues: formResult.extractedFields,
      analytics: analysisResult.analytics,
      summary: analysisResult.analytics.summary,
      processing_time_ms: Date.now() - startTime,
      extraction_success: {
        form_fields: formResult.success,
        conversation_analysis: analysisResult.success,
        overall: formResult.success && analysisResult.success,
      },
    };
    logger.info("Complete extraction process finished", "MAIN", {
      conversationId,
      totalTimeMs: Date.now() - startTime,
      overallSuccess: response.extraction_success.overall,
      savedFieldsCount: savedFieldsCount,
    });
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    logger.error("Complete extraction process failed", "MAIN", error);
    // Even if extraction fails completely, try to send notifications
    try {
      if (parsedBody?.conversationId) {
        logger.info(
          "Attempting to send notifications despite extraction failure",
          "MAIN",
        );
        await sendNotifications(parsedBody.conversationId);
      }
    } catch (fallbackError) {
      logger.error("Fallback notification also failed", "MAIN", fallbackError);
    }
    return errorResponse({
      fileName: "extract-form-fields/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
}
serve(handler);
