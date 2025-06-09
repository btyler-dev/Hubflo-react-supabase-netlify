/**
 * User information formatting module
 */
import { AgentChatUser } from "./types.ts";
import * as logger from "./logger.ts";

/**
 * Formats user information as a clean string with only non-empty fields
 * @param user The agent chat user object with potential custom fields
 * @returns Formatted string "User information: name=xxxx email=xxxx custom_field=xxx"
 */
export function formatUserInformation(user: AgentChatUser): string {
  if (!user) return "";

  // For debugging - log the entire user object structure
  logger.debug(
    "Original user object JSON string:",
    "USER",
    JSON.stringify(user, null, 2)
  );
  logger.debug("Object keys at root level:", "USER", Object.keys(user));

  // Start with the base string
  let result = "You're chatting with: User information:";
  let hasAnyField = false;

  // Add standard fields if they exist - handle different possible field names
  // Name could be name or full_name
  const userName = user.name || user.full_name;
  if (userName && userName.trim()) {
    result += ` name=${userName.trim()}`;
    hasAnyField = true;
  }

  // Email
  if (user.email && user.email.trim()) {
    result += ` email=${user.email.trim()}`;
    hasAnyField = true;
  }

  // Phone - check multiple possible locations
  // Could be in: user.phone, user.full_phone, or user.agentChatUserData?.phone
  const userPhone =
    user.phone ||
    user.full_phone ||
    (user.agentChatUserData && user.agentChatUserData.phone);

  if (userPhone && String(userPhone).trim()) {
    result += ` phone=${String(userPhone).trim()}`;
    hasAnyField = true;
    logger.debug("Found phone number:", "USER", userPhone);
  } else {
    logger.debug("No phone number found. Checked properties:", "USER", {
      "user.phone": user.phone,
      "user.full_phone": user.full_phone,
      "user.agentChatUserData?.phone": user.agentChatUserData?.phone,
    });
  }

  // Handle pre-session fields
  // Log pre_session_fields for debugging
  logger.debug(
    "pre_session_fields property value:",
    "USER",
    user.pre_session_fields
  );
  logger.debug(
    "Type of pre_session_fields:",
    "USER",
    typeof user.pre_session_fields
  );

  if (user.pre_session_fields !== undefined) {
    if (typeof user.pre_session_fields === "string") {
      try {
        // Try to parse if it's a JSON string
        const parsed = JSON.parse(user.pre_session_fields);
        logger.debug("Parsed pre_session_fields from string:", "USER", parsed);
        user.pre_session_fields = parsed;
      } catch (e) {
        logger.debug(
          "Failed to parse pre_session_fields as JSON string:",
          "USER",
          e
        );
      }
    }
  }

  // First check pre_session_fields object
  if (user.pre_session_fields && typeof user.pre_session_fields === "object") {
    Object.entries(user.pre_session_fields).forEach(([key, value]) => {
      if (value && String(value).trim()) {
        result += ` ${key}=${String(value).trim()}`;
        hasAnyField = true;
        logger.debug(`Added pre_session field: ${key}=${value}`, "USER");
      }
    });
  }

  // Check if we need to look for agentChatUserData
  if (user.agentChatUserData && typeof user.agentChatUserData === "object") {
    logger.debug(
      "Found agentChatUserData:",
      "USER",
      JSON.stringify(user.agentChatUserData)
    );

    // Process custom fields from agentChatUserData
    Object.entries(user.agentChatUserData).forEach(([key, value]) => {
      // Skip standard fields we've already processed
      if (
        !["name", "email", "phone"].includes(key) &&
        value &&
        String(value).trim()
      ) {
        result += ` ${key}=${String(value).trim()}`;
        hasAnyField = true;
        logger.debug(
          `Added field from agentChatUserData: ${key}=${value}`,
          "USER"
        );
      }
    });
  }

  // Check for industry field specifically (could be in various locations)
  const industry =
    user.industry ||
    (typeof user.pre_session_fields === "object" &&
      user.pre_session_fields?.industry) ||
    user.agentChatUserData?.industry;
  if (industry && String(industry).trim() && !result.includes("industry=")) {
    result += ` industry=${String(industry).trim()}`;
    hasAnyField = true;
    logger.debug(`Added industry field: ${industry}`, "USER");
  }

  // Then check for any other properties directly on user that might be custom fields
  // Skip standard fields and common technical properties
  const standardFields = [
    "id",
    "name",
    "full_name",
    "email",
    "phone",
    "full_phone",
    "pre_session_fields",
    "created_at",
    "updated_at",
    "is_anonymous",
    "agentChatUserData",
    "industry",
  ];

  Object.entries(user).forEach(([key, value]) => {
    if (
      !standardFields.includes(key) &&
      !key.startsWith("_") &&
      value &&
      String(value).trim()
    ) {
      result += ` ${key}=${String(value).trim()}`;
      hasAnyField = true;
      logger.debug(`Added field from user object: ${key}=${value}`, "USER");
    }
  });

  logger.debug("Final formatted string:", "USER", result);
  logger.debug("Has any fields:", "USER", hasAnyField);

  // Return empty string if no fields were added
  return hasAnyField ? result : "";
}
