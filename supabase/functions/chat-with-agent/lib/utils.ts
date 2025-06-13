/**
 * Utilities and shared helper functions
 */

import { corsHeaders as sharedCorsHeaders } from "../../_shared/cors.ts";

/**
 * Re-export CORS headers for backward compatibility
 */
export const corsHeaders = sharedCorsHeaders;

/**
 * Find the latest user message in a conversation
 */
export function findLatestUserMessage(
  messages: Array<{ type: string; content: string }>,
): { content: string } | null {
  if (!messages || messages.length === 0) {
    return null;
  }

  // Filter for user messages and get the last one
  const userMessages = messages.filter((m) => m.type === "user");

  if (userMessages.length === 0) {
    return null;
  }

  return userMessages[userMessages.length - 1];
}

/**
 * Extract usage statistics from OpenAI response
 */
export function extractUsageStats(data: any): {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
} | null {
  if (!data.usage) {
    return null;
  }

  return {
    prompt_tokens: data.usage.prompt_tokens,
    completion_tokens: data.usage.completion_tokens,
    total_tokens: data.usage.total_tokens,
  };
}

/**
 * Map internal error messages to user-friendly, non-technical messages for the chat UI
 */
function mapErrorToUserMessage(error: Error): string {
  const msg = error.message || "";
  if (msg.includes("OpenAI API key is not configured"))
    return "The AI service is temporarily unavailable. Please try again later.";
  if (msg.includes("Invalid request format"))
    return "Sorry, there was a problem understanding your message. Please try again.";
  if (msg.includes("Missing required parameters"))
    return "Sorry, something went wrong. Please try again or contact support.";
  if (msg.includes("No user message found"))
    return "Sorry, we couldn't process your message. Please try again.";
  if (msg.includes("File search capability not available"))
    return "Document search is not available at the moment. Please try again later.";
  if (msg.includes("Failed to parse OpenAI response"))
    return "Sorry, the AI could not process your request. Please try again.";
  if (msg.includes("OpenAI API error"))
    return "The AI service is temporarily unavailable. Please try again later.";
  if (msg.includes("No assistant message found"))
    return "Sorry, the AI could not generate a response. Please try again.";
  if (msg.includes("Expected function call not found"))
    return "Sorry, the AI could not complete your request. Please try again.";
  if (msg.includes("Failed to fetch form fields"))
    return "Sorry, we couldn't load all required information. Please try again later.";
  if (msg.includes("Failed to save website URL"))
    return "Sorry, we couldn't save your website. Please try again.";
  if (msg.includes("Failed to call Edge Function"))
    return "Sorry, the AI service is temporarily unavailable. Please try again later.";
  if (msg.includes("Failed to generate agent setup"))
    return "Sorry, we couldn't generate your agent setup. Please try again.";
  if (msg.includes("Failed to get last agent function call"))
    return "Sorry, we couldn't retrieve the last agent function call. Please try again.";
  if (msg.toLowerCase().includes("timeout"))
    return "The AI service took too long to respond. Please try again.";
  if (msg.toLowerCase().includes("network"))
    return "Network error. Please check your connection and try again.";
  // Fallback for all other errors
  return "Sorry, something went wrong. Please try again or contact support.";
}

/**
 * Create an error response with proper headers
 */
export function createErrorResponse(
  error: Error,
  status: number = 500,
): Response {
  // Always log the real error for debugging
  console.error("[chat-with-agent] Internal error:", error);
  return new Response(
    JSON.stringify({
      error: mapErrorToUserMessage(error),
      timestamp: new Date().toISOString(),
      // Do not include stack or details in the response to the user
    }),
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    },
  );
}
