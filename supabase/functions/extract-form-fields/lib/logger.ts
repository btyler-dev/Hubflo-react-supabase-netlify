/**
 * Centralized logging module for extract-form-fields edge function
 */ const FUNCTION_NAME = "extract-form-fields";
const DEBUG = Deno.env.get("DEBUG") === "true";
/**
 * Log informational message
 */ export function info(message, tag = "GENERAL", data) {
  if (DEBUG || tag !== "GENERAL") {
    console.log(`[FN:${FUNCTION_NAME}][${tag}] ${message}`, data !== undefined ? data : "");
  }
}
/**
 * Log error message
 */ export function error(message, tag = "GENERAL", error1) {
  console.error(`[FN:${FUNCTION_NAME}][${tag}][ERROR] ${message}`, error1 || "");
}
/**
 * Log warning message
 */ export function warn(message, tag = "GENERAL", data) {
  console.warn(`[FN:${FUNCTION_NAME}][${tag}][WARN] ${message}`, data !== undefined ? data : "");
}
/**
 * Log debug message (only when DEBUG=true)
 */ export function debug(message, tag = "GENERAL", data) {
  if (DEBUG) {
    console.log(`[FN:${FUNCTION_NAME}][${tag}][DEBUG] ${message}`, data !== undefined ? data : "");
  }
}
/**
 * Log critical message (always shown)
 */ export function critical(message, tag = "GENERAL", data) {
  console.log(`[FN:${FUNCTION_NAME}][${tag}][CRITICAL] ${message}`, data !== undefined ? data : "");
}
