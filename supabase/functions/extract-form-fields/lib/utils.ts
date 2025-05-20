/**
 * Utility functions for the extract-form-fields edge function
 */

import { ExtractResponse } from "./types.ts";
import * as logger from "./logger.ts";

// CORS headers for the API responses
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

/**
 * Format messages from the database for OpenAI API
 * @param messages Database messages
 * @returns Formatted messages for OpenAI
 */
export function formatConversation(messages: any[]) {
  logger.debug("Formatting conversation messages", "GENERAL", messages.length);
  return messages.map((msg) => {
    return {
      role: msg.sender_type === "ai" ? "assistant" : "user",
      content: msg.content,
    };
  });
}

/**
 * Create a standardized error response
 * @param error Error object or message
 * @returns Response object with error details
 */
export function createErrorResponse(error: Error | string): Response {
  const errorMessage = error instanceof Error ? error.message : error;

  const errorResponse: ExtractResponse = {
    success: false,
    error: errorMessage || "An unexpected error occurred",
  };

  logger.error("Returning error response", "GENERAL", errorResponse);

  return new Response(JSON.stringify(errorResponse), {
    status: 500,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Validate required credentials are available in the environment
 * @returns Object containing required credentials or error
 */
export function validateCredentials() {
  const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!openAIApiKey) {
    logger.error("Missing OpenAI API key");
    throw new Error("OpenAI API key is not configured");
  }

  if (!supabaseUrl || !supabaseKey) {
    logger.error("Missing Supabase credentials");
    throw new Error("Missing Supabase credentials");
  }

  return { openAIApiKey, supabaseUrl, supabaseKey };
}

/**
 * Get the current timestamp for database operations
 * @returns ISO string of current date/time
 */
export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}
