/**
 * Utilities and shared helper functions
 */

/**
 * CORS headers for Edge Function responses
 */
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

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
