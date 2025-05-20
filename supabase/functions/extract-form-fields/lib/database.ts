/**
 * Database operations for the extract-form-fields edge function
 */

import { FormField, Message, FieldValue, DiscoveredValue } from "./types.ts";
import * as logger from "./logger.ts";
import { getCurrentTimestamp } from "./utils.ts";

// Get Supabase credentials
const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

/**
 * Get agent ID from conversation if not provided
 * @param conversationId The conversation ID
 * @returns The agent ID
 */
export async function getAgentIdFromConversation(
  conversationId: string
): Promise<string> {
  logger.info(`Fetching agent ID for conversation: ${conversationId}`, "DB");

  const response = await fetch(
    `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}&select=agent_id`,
    {
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    logger.error(`Failed to fetch conversation: ${errorText}`, "DB");
    throw new Error(`Failed to fetch conversation: ${errorText}`);
  }

  const data = await response.json();
  if (!data || data.length === 0) {
    logger.error(`Conversation not found: ${conversationId}`, "DB");
    throw new Error(`Conversation not found: ${conversationId}`);
  }

  const agentId = data[0].agent_id;
  logger.info(`Found agent ID: ${agentId}`, "DB");
  return agentId;
}

/**
 * Fetch form fields for an agent
 * @param agentId The agent ID
 * @returns Array of form fields
 */
export async function getFormFields(agentId: string): Promise<FormField[]> {
  logger.info(`Fetching form fields for agent: ${agentId}`, "DB");

  const response = await fetch(
    `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agentId}&order=position.asc`,
    {
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    logger.error(`Failed to fetch form fields: ${errorText}`, "DB");
    throw new Error(`Failed to fetch form fields: ${errorText}`);
  }

  const formFields = await response.json();
  logger.info(`Found ${formFields.length} form fields`, "DB");
  return formFields;
}

/**
 * Fetch messages for a conversation
 * @param conversationId The conversation ID
 * @returns Array of messages
 */
export async function getConversationMessages(
  conversationId: string
): Promise<Message[]> {
  logger.info(`Fetching messages for conversation: ${conversationId}`, "DB");

  const response = await fetch(
    `${supabaseUrl}/rest/v1/messages?conversation_id=eq.${conversationId}&order=created_at.asc`,
    {
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    logger.error(`Failed to fetch messages: ${errorText}`, "DB");
    throw new Error(`Failed to fetch messages: ${errorText}`);
  }

  const messages = await response.json();
  logger.info(`Fetched ${messages.length} messages`, "DB");

  if (messages.length === 0) {
    logger.error("No messages found in the conversation", "DB");
    throw new Error("No messages found in the conversation");
  }

  return messages;
}

/**
 * Save field value to database
 * @param value Field value to save
 * @returns The saved value or null if failed
 */
export async function saveFieldValue(
  conversationId: string,
  fieldId: string,
  value: string
): Promise<FieldValue | null> {
  logger.info(`Saving field value for field ID: ${fieldId}`, "STORAGE");

  // Verify the table exists first
  try {
    const tableCheck = await fetch(
      `${supabaseUrl}/rest/v1/conversation_field_values?limit=1`,
      {
        method: "HEAD",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!tableCheck.ok) {
      logger.error(
        "Table 'conversation_field_values' may not exist!",
        "STORAGE"
      );
    }
  } catch (error) {
    logger.error("Error checking if table exists:", "STORAGE", error);
  }

  const timestamp = getCurrentTimestamp();

  const requestBody = {
    conversation_id: conversationId,
    field_id: fieldId,
    value: value,
    created_at: timestamp,
    updated_at: timestamp,
  };

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversation_field_values`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Failed to store field value: ${errorText}`, "STORAGE");
      return null;
    }

    const data = await response.json();
    logger.info("Field value saved successfully", "STORAGE");
    return data[0];
  } catch (error) {
    logger.error("Exception during save operation:", "STORAGE", error);
    return null;
  }
}

/**
 * Save discovered value to database
 * @param conversationId The conversation ID
 * @param key The key name for the discovered value
 * @param value The value content
 * @returns Boolean indicating success
 */
export async function saveDiscoveredValue(
  conversationId: string,
  key: string,
  value: string
): Promise<boolean> {
  logger.info(`Saving discovered value: ${key}`, "STORAGE");

  if (!value || typeof value !== "string" || value.trim() === "") {
    logger.info(`Skipping empty discovered value: ${key}`, "STORAGE");
    return false;
  }

  const timestamp = getCurrentTimestamp();

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversation_discovered_values`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          conversation_id: conversationId,
          key_name: key,
          value: value,
          created_at: timestamp,
          updated_at: timestamp,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Failed to store discovered value: ${errorText}`, "STORAGE");
      return false;
    }

    logger.info(`Successfully stored discovered value: ${key}`, "STORAGE");
    return true;
  } catch (error) {
    logger.error(`Error storing discovered value:`, "STORAGE", error);
    return false;
  }
}

/**
 * Update conversation summary
 * @param conversationId The conversation ID
 * @param summary The summary text
 * @returns Boolean indicating success
 */
export async function updateConversationSummary(
  conversationId: string,
  summary: string
): Promise<boolean> {
  logger.info("Updating conversation summary", "STORAGE");

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          summary: summary,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(
        `Failed to store conversation summary: ${errorText}`,
        "STORAGE"
      );
      return false;
    }

    logger.info("Conversation summary saved successfully", "STORAGE");

    // Verify the summary was saved correctly
    const verifySuccess = await verifyConversationSummary(
      conversationId,
      summary
    );
    return verifySuccess;
  } catch (error) {
    logger.error("Error updating conversation summary:", "STORAGE", error);
    return false;
  }
}

/**
 * Verify conversation summary was saved correctly
 * @param conversationId The conversation ID
 * @param originalSummary The original summary to verify against
 * @returns Boolean indicating verification success
 */
async function verifyConversationSummary(
  conversationId: string,
  originalSummary: string
): Promise<boolean> {
  logger.debug(
    "Verifying conversation summary was saved correctly",
    "VALIDATION"
  );

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}&select=id,summary`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!response.ok) {
      logger.error(
        "Failed to retrieve conversation for verification",
        "VALIDATION"
      );
      return false;
    }

    const data = await response.json();
    if (!data || data.length === 0) {
      logger.error(
        "Could not retrieve conversation data for verification",
        "VALIDATION"
      );
      return false;
    }

    const savedSummary = data[0].summary;

    if (savedSummary === originalSummary) {
      logger.debug(
        "Summary verification passed - saved correctly",
        "VALIDATION"
      );
      return true;
    } else {
      logger.error("Summary verification failed!", "VALIDATION");
      logger.error(
        `Original summary: ${originalSummary.substring(0, 50)}...`,
        "VALIDATION"
      );
      logger.error(
        `Saved summary: ${savedSummary ? savedSummary.substring(0, 50) + "..." : "empty"}`,
        "VALIDATION"
      );
      return false;
    }
  } catch (error) {
    logger.error("Exception during summary verification:", "VALIDATION", error);
    return false;
  }
}
