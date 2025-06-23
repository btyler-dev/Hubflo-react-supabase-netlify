// Utility for consistent error responses and logging
// Usage: errorResponse({ fileName: 'admin-vector-store-debug/index.ts', functionName: 'handler', message: '...', status: 400, details: err })
import { corsHeaders } from "./cors.ts";

interface ErrorResponseOptions {
  fileName: string;
  functionName: string;
  message?: string;
  status?: number;
  details?: any;
}

const statusMessages: Record<number, string> = {
  400: "Bad request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not found",
  500: "Internal server error",
};

export function errorResponse({
  fileName,
  functionName,
  message,
  status = 400,
  details,
}: ErrorResponseOptions) {
  // Log error with file and function context
  console.error(
    `[${fileName} > ${functionName}]`,
    message || statusMessages[status] || "Something went wrong",
    details || "",
  );

  const errorMsg = message || statusMessages[status] || "Something went wrong";
  return new Response(JSON.stringify({ error: errorMsg }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}