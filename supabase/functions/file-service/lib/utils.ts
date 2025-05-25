/**
 * Utility functions for the file-service edge function
 */

import { ErrorResponse } from "./types.ts";
import * as logger from "./logger.ts";

// CORS headers for the API responses
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

/**
 * Create a standardized error response
 * @param error Error object or message
 * @returns Response object with error details
 */
export function createErrorResponse(error: Error | string): Response {
  const errorMessage = error instanceof Error ? error.message : error;

  const errorResponse: ErrorResponse = {
    error: errorMessage || "An unexpected error occurred",
    details: error instanceof Error ? error.stack : undefined,
    timestamp: new Date().toISOString(),
  };

  logger.error("Returning error response", "ERROR", errorResponse);

  return new Response(JSON.stringify(errorResponse), {
    status: 500,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Validate required credentials are available in the environment
 * @returns Object containing required credentials or throws an error
 */
export function validateCredentials(): { openAIApiKey: string } {
  const openAIApiKey = Deno.env.get("OPENAI_API_KEY");

  if (!openAIApiKey) {
    logger.error("Missing OpenAI API key");
    throw new Error("OpenAI API key is not configured");
  }

  return { openAIApiKey };
}

/**
 * Create a success response with the provided data
 * @param data Response data to return
 * @returns Response object with the data
 */
export function createSuccessResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
