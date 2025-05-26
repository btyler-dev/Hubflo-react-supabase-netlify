/**
 * Centralized logging module for file-service edge function
 */

const FUNCTION_NAME = "file-service";
const DEBUG = Deno.env.get("DEBUG") === "true";

type LogTags =
  | "GENERAL"
  | "FILE"
  | "VECTOR"
  | "API"
  | "ERROR"
  | "UPLOAD"
  | "DELETE"
  | "VALIDATION"
  | "OPENAI"
  | "RESPONSE"
  | "REQUEST"
  | "SUCCESS"
  | "TIMING";

/**
 * Log informational message
 */
export function info(
  message: string,
  tag: LogTags = "GENERAL",
  data?: unknown
): void {
  if (DEBUG || tag !== "GENERAL") {
    console.log(
      `[FN:${FUNCTION_NAME}][${tag}] ${message}`,
      data !== undefined ? data : ""
    );
  }
}

/**
 * Log error message
 */
export function error(
  message: string,
  tag: LogTags = "ERROR",
  error?: unknown
): void {
  console.error(`[FN:${FUNCTION_NAME}][${tag}][ERROR] ${message}`, error || "");
}

/**
 * Log debug message (only when DEBUG=true)
 */
export function debug(
  message: string,
  tag: LogTags = "GENERAL",
  data?: unknown
): void {
  if (DEBUG) {
    console.log(
      `[FN:${FUNCTION_NAME}][${tag}][DEBUG] ${message}`,
      data !== undefined ? data : ""
    );
  }
}

/**
 * Log critical message (always shown)
 */
export function critical(
  message: string,
  tag: LogTags = "GENERAL",
  data?: unknown
): void {
  console.log(
    `[FN:${FUNCTION_NAME}][${tag}][CRITICAL] ${message}`,
    data !== undefined ? data : ""
  );
}

/**
 * Log success message (always shown)
 */
export function success(
  message: string,
  tag: LogTags = "SUCCESS",
  data?: unknown
): void {
  console.log(
    `[FN:${FUNCTION_NAME}][${tag}][SUCCESS] ✅ ${message}`,
    data !== undefined ? data : ""
  );
}

/**
 * Log file upload details
 */
export function logFileUpload(
  file: File,
  purpose: string,
  sourceType?: string | null,
  agentId?: string,
  organizationId?: string
): void {
  info("📁 File upload initiated", "UPLOAD", {
    filename: file.name,
    size: `${file.size} bytes (${(file.size / 1024).toFixed(2)} KB)`,
    type: file.type,
    purpose,
    sourceType: sourceType || "unknown",
    agentId: agentId || "none",
    organizationId: organizationId || "none",
    timestamp: new Date().toISOString(),
  });
}

/**
 * Log OpenAI API request details
 */
export function logOpenAIRequest(
  method: string,
  url: string,
  headers: Record<string, string>,
  bodySize?: number
): void {
  info(`🚀 OpenAI API Request: ${method} ${url}`, "OPENAI", {
    method,
    url,
    headers: {
      ...headers,
      Authorization: headers.Authorization ? "[REDACTED]" : undefined,
    },
    bodySize: bodySize ? `${bodySize} bytes` : "no body",
    timestamp: new Date().toISOString(),
  });
}

/**
 * Log OpenAI API response details
 */
export function logOpenAIResponse(
  status: number,
  statusText: string,
  responseData?: any,
  duration?: number
): void {
  const isSuccess = status >= 200 && status < 300;
  const emoji = isSuccess ? "✅" : "❌";
  const tag = isSuccess ? "SUCCESS" : "ERROR";

  info(`${emoji} OpenAI API Response: ${status} ${statusText}`, tag, {
    status,
    statusText,
    success: isSuccess,
    responseData: responseData
      ? {
          id: responseData.id,
          object: responseData.object,
          filename: responseData.filename,
          purpose: responseData.purpose,
          bytes: responseData.bytes,
          created_at: responseData.created_at,
        }
      : "no data",
    duration: duration ? `${duration}ms` : "unknown",
    timestamp: new Date().toISOString(),
  });
}

/**
 * Log vector store operation
 */
export function logVectorStoreOperation(
  operation: string,
  vectorStoreId: string,
  fileId?: string,
  success?: boolean
): void {
  const emoji = success === true ? "✅" : success === false ? "❌" : "🔄";
  info(`${emoji} Vector Store ${operation}`, "VECTOR", {
    operation,
    vectorStoreId,
    fileId: fileId || "none",
    success,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Log timing information
 */
export function logTiming(
  operation: string,
  startTime: number,
  endTime?: number
): void {
  const duration = endTime ? endTime - startTime : Date.now() - startTime;
  info(`⏱️ ${operation} completed in ${duration}ms`, "TIMING", {
    operation,
    duration: `${duration}ms`,
    startTime: new Date(startTime).toISOString(),
    endTime: new Date(endTime || Date.now()).toISOString(),
  });
}
