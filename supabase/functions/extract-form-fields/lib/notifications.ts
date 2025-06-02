import * as logger from "./logger.ts";

/**
 * Send notifications after conversation completion
 */
export async function sendNotifications(conversationId: string): Promise<void> {
  try {
    logger.info("Triggering notifications for completed conversation", "NOTIFICATIONS", {
      conversationId
    });

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase configuration for notifications");
    }

    const notificationResponse = await fetch(
      `${supabaseUrl}/functions/v1/notifications-post-chat-completion`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          conversationId,
        }),
      }
    );

    if (!notificationResponse.ok) {
      const errorText = await notificationResponse.text();
      logger.error(
        `Failed to trigger notifications: ${notificationResponse.status} ${errorText}`,
        "NOTIFICATIONS"
      );
      throw new Error(`Notification request failed: ${errorText}`);
    }

    const notificationResult = await notificationResponse.json();
    logger.info(
      "Notifications triggered successfully",
      "NOTIFICATIONS",
      notificationResult
    );

  } catch (error) {
    logger.error(
      "Failed to send notifications",
      "NOTIFICATIONS",
      error
    );
    // Don't throw - notifications failing shouldn't break the main flow
    // The calling function can decide how to handle this
  }
} 