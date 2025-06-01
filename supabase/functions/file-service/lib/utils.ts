import { corsHeaders } from "../../_shared/cors.ts";
import type { ErrorResponse, SuccessResponse } from "./types.ts";

// Re-export CORS headers for convenience
export { corsHeaders };

/**
 * Validates required environment variables and credentials
 */
export function validateCredentials(): { openAIApiKey: string } {
  const openAIApiKey = Deno.env.get("OPENAI_API_KEY");

  if (!openAIApiKey) {
    throw new Error("Missing OpenAI API key");
  }

  return { openAIApiKey };
}

/**
 * Creates a standardized error response
 */
export function createErrorResponse(
  error: Error | string,
  status: number = 500,
  stage?: string
): Response {
  const errorMessage = error instanceof Error ? error.message : error;
  
  const errorResponse: ErrorResponse = {
    error: errorMessage,
    timestamp: new Date().toISOString(),
    ...(stage && { stage })
  };

  console.error(`[ERROR] ${errorMessage}`, { status, stage });

  return new Response(JSON.stringify(errorResponse), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Creates a standardized success response
 */
export function createSuccessResponse(
  data: any,
  status: number = 200
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Creates a validation error response for missing required fields
 */
export function createValidationError(message: string): Response {
  return createErrorResponse(message, 400);
}

/**
 * Safely parses JSON from request body with error handling
 */
export async function parseRequestBody(req: Request): Promise<any> {
  try {
    return await req.json();
  } catch (parseError: unknown) {
    const errorMessage = parseError instanceof Error ? parseError.message : String(parseError);
    console.error("[ERROR] Failed to parse request JSON:", parseError);
    throw new Error(`Invalid JSON in request body: ${errorMessage}`);
  }
}

/**
 * Logs detailed file information from OpenAI responses
 */
export function logFileInfo(data: any, context: string = "File"): void {
  console.log(`[DEBUG] OpenAI ${context} response:`, {
    id: data.id,
    filename: data.filename,
    bytes: data.bytes,
    purpose: data.purpose,
    created_at: data.created_at,
    object: data.object
  });
  
  // Check for potential empty file
  if (data.bytes === 0 || data.bytes === undefined) {
    console.log(`[WARNING] ${context} appears to be empty! Bytes: ${data.bytes}`);
  } else {
    console.log(`[DEBUG] ${context} size verified: ${data.bytes} bytes (${(data.bytes / 1024).toFixed(2)} KB)`);
  }
}

/**
 * Creates a vector store name for organizations
 */
export function createOrgVectorStoreName(organizationId: string): string {
  return `org-files-${organizationId}`;
}

/**
 * Creates a vector store name for agents
 */
export function createAgentVectorStoreName(agentId: string): string {
  return `agent-files-${agentId}`;
}

/**
 * Extracts organization ID from vector store name
 */
export function extractOrgIdFromVectorStoreName(name: string): string | null {
  const match = name.match(/org-files-(.+)/);
  return match ? match[1] : null;
}

/**
 * Extracts agent ID from vector store name
 */
export function extractAgentIdFromVectorStoreName(name: string): string | null {
  const match = name.match(/agent-files-(.+)/);
  return match ? match[1] : null;
}

/**
 * Handles graceful 404 responses for file deletion
 */
export function handleFileNotFound(fileId: string): Response {
  return createSuccessResponse({
    deleted: true,
    id: fileId,
    message: "File not found. It may have been already deleted.",
  });
}

/**
 * Handles graceful 403 responses for file listing
 */
export function handleListingNotPermitted(vectorStoreId?: string): Response {
  const message = vectorStoreId 
    ? `File listing not permitted for vector store ${vectorStoreId}`
    : "File listing not permitted";
    
  console.log(`[DEBUG] ${message}`);
  
  return createSuccessResponse({
    object: "list",
    data: [],
    has_more: false,
    message: "File listing not permitted",
  });
}

/**
 * Creates an empty list response for error cases
 */
export function createEmptyListResponse(error?: string): Response {
  return createSuccessResponse({
    object: "list",
    data: [],
    has_more: false,
    ...(error && { error })
  });
}

/**
 * Validates required fields for different request types
 */
export function validateRequiredFields(
  body: any,
  requiredFields: string[]
): void {
  const missingFields = requiredFields.filter(field => !body[field]);
  
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
  }
}

/**
 * Creates a timeout controller for API requests
 */
export function createTimeoutController(timeoutMs: number = 30000): AbortController {
  const controller = new AbortController();
  
  setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  
  return controller;
}

/**
 * Formats error message for unknown errors
 */
export function formatUnknownError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Checks if a request is a file upload (multipart/form-data)
 */
export function isFileUploadRequest(req: Request): boolean {
  return req.headers.get("content-type")?.includes("multipart/form-data") ?? false;
}

/**
 * Extracts form data from file upload requests
 */
export async function extractFileUploadData(req: Request) {
  const formData = await req.formData();
  
  const fileEntry = formData.get("file");
  
  // Validate that the file entry is actually a File object
  if (fileEntry && !(fileEntry instanceof File)) {
    throw new Error("Invalid file data: expected File object but received " + typeof fileEntry);
  }
  
  return {
    file: fileEntry as File | null,
    purpose: (formData.get("purpose") as string) || "user_data",
    sourceType: (formData.get("source_type") as string) || null,
    agentId: (formData.get("agent_id") as string) || null,
    organizationId: (formData.get("organization_id") as string) || null,
  };
} 