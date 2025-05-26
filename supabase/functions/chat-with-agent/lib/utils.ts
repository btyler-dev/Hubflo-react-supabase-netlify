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
  messages: Array<{ type: string; content: string }>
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
 * Create an error response with proper headers
 */
export function createErrorResponse(
  error: Error,
  status: number = 500
): Response {
  return new Response(
    JSON.stringify({
      error: error.message || "An unexpected error occurred",
      timestamp: new Date().toISOString(),
      details: error.stack || "No stack trace available",
    }),
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    }
  );
}
