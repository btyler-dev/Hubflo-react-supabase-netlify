/**
 * OpenAI API Service
 * Centralized module for interacting with OpenAI APIs
 */

import * as logger from "./logger.ts";

/**
 * Make a request to the OpenAI Files API
 * @param endpoint The endpoint path after https://api.openai.com/v1/files
 * @param method HTTP method to use
 * @param options Request options including body and headers
 * @param apiKey OpenAI API key
 * @returns API response data
 */
export async function callOpenAIFileAPI(
  endpoint: string,
  method: string,
  apiKey: string,
  options: {
    body?: FormData | string;
    headers?: Record<string, string>;
  } = {}
): Promise<any> {
  const startTime = Date.now();

  // Handle endpoints - if empty, don't add slash
  const path = endpoint
    ? endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`
    : "";
  const url = `https://api.openai.com/v1/files${path}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    ...options.headers,
  };

  // Don't set content-type for FormData, browser will set it with boundary
  if (
    !(options.body instanceof FormData) &&
    method !== "GET" &&
    method !== "DELETE"
  ) {
    headers["Content-Type"] = "application/json";
  }

  // Log the request details
  const bodySize =
    options.body instanceof FormData
      ? Array.from(options.body.entries()).reduce((size, [key, value]) => {
          if (value instanceof File) return size + value.size;
          return size + (typeof value === "string" ? value.length : 0);
        }, 0)
      : options.body
        ? options.body.length
        : 0;

  logger.logOpenAIRequest(method, url, headers, bodySize);

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: options.body,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const endTime = Date.now();
    const duration = endTime - startTime;

    if (!response.ok) {
      let errorData: any;
      try {
        errorData = await response.json();
        logger.logOpenAIResponse(
          response.status,
          response.statusText,
          errorData,
          duration
        );
        logger.error(
          `OpenAI Files API error: ${response.status}`,
          "OPENAI",
          errorData
        );
      } catch (err) {
        // Don't try to read response.text() after response.json() failed - body is already consumed
        logger.logOpenAIResponse(
          response.status,
          response.statusText,
          null,
          duration
        );
        logger.error(`Failed to parse error response as JSON`, "OPENAI");
        throw new Error(
          `OpenAI API error: ${response.status} - Response parse failed`
        );
      }

      throw new Error(
        `OpenAI API error: ${response.status} - ${
          errorData.error?.message || "Unknown error"
        }`
      );
    }

    const data = await response.json();
    logger.logOpenAIResponse(
      response.status,
      response.statusText,
      data,
      duration
    );

    // Log successful file operation details
    if (data.id && data.filename) {
      logger.success(`File operation completed: ${data.filename}`, "OPENAI", {
        fileId: data.id,
        filename: data.filename,
        bytes: data.bytes,
        purpose: data.purpose,
        status: data.status,
      });
    }

    return data;
  } catch (err) {
    clearTimeout(timeoutId);

    // Handle specific error types
    if (err.name === "AbortError") {
      logger.error(`OpenAI API request timeout after 30 seconds`, "OPENAI");
      throw new Error(
        `OpenAI API timeout: Request took longer than 30 seconds`
      );
    }

    logger.error(`OpenAI API network error:`, "OPENAI", err);
    throw new Error(`OpenAI API network error: ${err.message}`);
  }
}

/**
 * Make a request to the OpenAI Vector Stores API
 * @param endpoint The endpoint path after https://api.openai.com/v1/vector_stores
 * @param method HTTP method to use
 * @param options Request options including body and headers
 * @param apiKey OpenAI API key
 * @returns API response data
 */
export async function callOpenAIVectorStoreAPI(
  endpoint: string,
  method: string,
  apiKey: string,
  options: {
    body?: string | Record<string, unknown>;
    headers?: Record<string, string>;
  } = {}
): Promise<any> {
  const startTime = Date.now();

  // Handle endpoints with or without leading slash
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `https://api.openai.com/v1/vector_stores${path}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "OpenAI-Beta": "assistants=v2",
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Convert body object to string if it's not already a string
  let body: string | undefined;
  if (options.body && typeof options.body !== "string") {
    body = JSON.stringify(options.body);
  } else {
    body = options.body as string;
  }

  // Log the request details
  const bodySize = body ? body.length : 0;
  logger.logOpenAIRequest(method, url, headers, bodySize);

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const endTime = Date.now();
    const duration = endTime - startTime;

    if (!response.ok) {
      let errorData: any;
      try {
        errorData = await response.json();
        logger.logOpenAIResponse(
          response.status,
          response.statusText,
          errorData,
          duration
        );
        logger.error(
          `OpenAI Vector Store API error: ${response.status}`,
          "OPENAI",
          errorData
        );
      } catch (err) {
        // Don't try to read response.text() after response.json() failed - body is already consumed
        logger.logOpenAIResponse(
          response.status,
          response.statusText,
          null,
          duration
        );
        logger.error(`Failed to parse error response as JSON`, "OPENAI");
        throw new Error(
          `OpenAI API error: ${response.status} - Response parse failed`
        );
      }

      throw new Error(
        `OpenAI API error: ${response.status} - ${
          errorData.error?.message || "Unknown error"
        }`
      );
    }

    const data = await response.json();
    logger.logOpenAIResponse(
      response.status,
      response.statusText,
      data,
      duration
    );

    // Log successful vector store operation details
    if (data.id) {
      logger.success(`Vector store operation completed`, "OPENAI", {
        vectorStoreId: data.id,
        name: data.name,
        status: data.status,
        file_counts: data.file_counts,
        usage_bytes: data.usage_bytes,
      });
    }

    return data;
  } catch (err) {
    clearTimeout(timeoutId);

    // Handle specific error types
    if (err.name === "AbortError") {
      logger.error(`OpenAI API request timeout after 30 seconds`, "OPENAI");
      throw new Error(
        `OpenAI API timeout: Request took longer than 30 seconds`
      );
    }

    logger.error(`OpenAI API network error:`, "OPENAI", err);
    throw new Error(`OpenAI API network error: ${err.message}`);
  }
}

/**
 * Make a request to the OpenAI Vector Store Files API
 * @param vectorStoreId The vector store ID
 * @param endpoint The endpoint path after /vector_stores/{vector_store_id}/files
 * @param method HTTP method to use
 * @param options Request options including body and headers
 * @param apiKey OpenAI API key
 * @returns API response data
 */
export async function callOpenAIVectorStoreFileAPI(
  vectorStoreId: string,
  endpoint: string,
  method: string,
  apiKey: string,
  options: {
    body?: string | Record<string, unknown>;
    headers?: Record<string, string>;
  } = {}
): Promise<any> {
  const startTime = Date.now();

  // Handle endpoints with or without leading slash
  const path = endpoint
    ? endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`
    : "";
  const url = `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files${path}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "OpenAI-Beta": "assistants=v2",
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Convert body object to string if it's not already a string
  let body: string | undefined;
  if (options.body && typeof options.body !== "string") {
    body = JSON.stringify(options.body);
  } else {
    body = options.body as string;
  }

  // Log the request details
  const bodySize = body ? body.length : 0;
  logger.logOpenAIRequest(method, url, headers, bodySize);

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const endTime = Date.now();
    const duration = endTime - startTime;

    if (!response.ok) {
      let errorData: any;
      try {
        errorData = await response.json();
        logger.logOpenAIResponse(
          response.status,
          response.statusText,
          errorData,
          duration
        );
        logger.error(
          `OpenAI Vector Store Files API error: ${response.status}`,
          "OPENAI",
          errorData
        );
      } catch (err) {
        // Don't try to read response.text() after response.json() failed - body is already consumed
        logger.logOpenAIResponse(
          response.status,
          response.statusText,
          null,
          duration
        );
        logger.error(`Failed to parse error response as JSON`, "OPENAI");
        throw new Error(
          `OpenAI API error: ${response.status} - Response parse failed`
        );
      }

      throw new Error(
        `OpenAI API error: ${response.status} - ${
          errorData.error?.message || "Unknown error"
        }`
      );
    }

    const data = await response.json();
    logger.logOpenAIResponse(
      response.status,
      response.statusText,
      data,
      duration
    );

    // Log successful vector store file operation details
    if (data.id || data.data) {
      const isListOperation = Array.isArray(data.data);
      if (isListOperation) {
        logger.success(`Vector store files listed`, "OPENAI", {
          vectorStoreId,
          fileCount: data.data.length,
          hasMore: data.has_more,
          firstId: data.first_id,
          lastId: data.last_id,
        });
      } else {
        logger.success(`Vector store file operation completed`, "OPENAI", {
          vectorStoreId,
          fileId: data.id,
          status: data.status,
          usage_bytes: data.usage_bytes,
        });
      }
    }

    return data;
  } catch (err) {
    clearTimeout(timeoutId);

    // Handle specific error types
    if (err.name === "AbortError") {
      logger.error(`OpenAI API request timeout after 30 seconds`, "OPENAI");
      throw new Error(
        `OpenAI API timeout: Request took longer than 30 seconds`
      );
    }

    logger.error(`OpenAI API network error:`, "OPENAI", err);
    throw new Error(`OpenAI API network error: ${err.message}`);
  }
}
