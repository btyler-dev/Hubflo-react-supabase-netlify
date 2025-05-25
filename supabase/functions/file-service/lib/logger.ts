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
  | "VALIDATION";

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
