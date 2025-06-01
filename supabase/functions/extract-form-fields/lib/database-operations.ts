import * as logger from "./logger.ts";
import { ConversationAnalytics, ExtractionResult, ConversationAnalysisResult } from "./types.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

/**
 * Update conversation with extracted data and analytics
 */
export async function updateConversationData(
  conversationId: string,
  data: {
    formFields?: ExtractionResult;
    conversationAnalysis?: ConversationAnalysisResult;
  }
): Promise<void> {
  try {
    logger.info("Updating conversation with extracted data", "DATABASE", {
      conversationId,
      hasFormFields: !!data.formFields,
      hasAnalytics: !!data.conversationAnalysis
    });

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase configuration");
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    // Handle form fields data
    if (data.formFields) {
      // Note: Form field values are stored separately, not in the conversations table
      updateData.form_extraction_success = data.formFields.success;
      if (!data.formFields.success) {
        updateData.form_extraction_error = 'Failed to extract form fields';
      }
    }

    // Handle conversation analytics
    if (data.conversationAnalysis) {
      const analytics = data.conversationAnalysis.analytics;
      
      // Store analytics fields directly in conversation table
      updateData.priority = analytics.priority;
      updateData.next_step = analytics.next_step;
      updateData.intent = analytics.intent;
      updateData.summary = analytics.summary;
      updateData.tags = analytics.tags || [];
      updateData.sentiment = analytics.sentiment;
      updateData.user_type = analytics.user_type;
      updateData.estimated_time_saved = analytics.estimated_time_saved;
      
      updateData.analytics_extraction_success = data.conversationAnalysis.success;
      if (!data.conversationAnalysis.success) {
        updateData.analytics_extraction_error = 'Failed to extract conversation analytics';
      }
    }

    // Update the conversation record
    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify(updateData),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Database update failed: ${response.status} ${errorText}`, "DATABASE");
      throw new Error(`Failed to update conversation: ${errorText}`);
    }

    logger.info("Successfully updated conversation in database", "DATABASE", {
      conversationId,
      fieldsUpdated: Object.keys(updateData).length
    });

  } catch (error) {
    logger.error("Database operation failed", "DATABASE", error);
    throw error;
  }
}

/**
 * Store extraction metrics for monitoring
 */
export async function storeExtractionMetrics(
  conversationId: string,
  formResult: ExtractionResult,
  analysisResult: ConversationAnalysisResult
): Promise<void> {
  try {
    const metrics = {
      conversation_id: conversationId,
      form_extraction_success: formResult.success,
      analytics_extraction_success: analysisResult.success,
      form_fields_count: Object.keys(formResult.extractedFields).length,
      tags_count: (analysisResult.analytics.tags || []).length,
      has_priority: analysisResult.analytics.priority !== null,
      has_summary: analysisResult.analytics.summary !== null,
      extraction_timestamp: new Date().toISOString()
    };

    const response = await fetch(
      `${supabaseUrl}/rest/v1/extraction_metrics`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify(metrics),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      logger.warn(`Failed to store extraction metrics: ${errorText}`, "METRICS");
      // Don't throw - metrics are nice to have but not critical
    } else {
      logger.info("Stored extraction metrics", "METRICS", {
        conversationId,
        success: true
      });
    }

  } catch (error) {
    logger.warn("Failed to store extraction metrics", "METRICS", error);
    // Don't throw - metrics failing shouldn't break the main flow
  }
} 