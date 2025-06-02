import * as logger from "./logger.ts";
import { ConversationAnalytics, ExtractionResult, ConversationAnalysisResult } from "./types.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

// Debug environment variables
logger.info("Environment check", "DATABASE", {
  hasSupabaseUrl: !!supabaseUrl,
  hasSupabaseKey: !!supabaseKey,
  supabaseUrlLength: supabaseUrl?.length || 0,
  supabaseKeyLength: supabaseKey?.length || 0
});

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
      updateData.status = analytics.status;
    }

    logger.info("Preparing database update", "DATABASE", {
      conversationId,
      updateFields: Object.keys(updateData),
      hasAnalytics: !!data.conversationAnalysis
    });

    // Update the conversation record
    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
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