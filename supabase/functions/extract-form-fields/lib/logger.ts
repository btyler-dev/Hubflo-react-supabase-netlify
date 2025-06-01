/**
 * Centralized logging module for extract-form-fields edge function
 */

const FUNCTION_NAME = "extract-form-fields";
const DEBUG = Deno.env.get("DEBUG") === "true";

type LogTags =
  | "GENERAL"
  | "DB"
  | "DATABASE"
  | "FIELD"
  | "FORM_EXTRACTION"
  | "CONVERSATION_ANALYSIS"
  | "SUMMARY"
  | "API"
  | "EXTRACTED"
  | "VALIDATION"
  | "STORAGE"
  | "METRICS";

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
  tag: LogTags = "GENERAL",
  error?: unknown
): void {
  console.error(`[FN:${FUNCTION_NAME}][${tag}][ERROR] ${message}`, error || "");
}

/**
 * Log warning message
 */
export function warn(
  message: string,
  tag: LogTags = "GENERAL",
  data?: unknown
): void {
  console.warn(`[FN:${FUNCTION_NAME}][${tag}][WARN] ${message}`, data !== undefined ? data : "");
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
