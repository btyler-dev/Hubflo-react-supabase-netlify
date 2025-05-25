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
  // Handle endpoints - if empty, don't add slash
  const path = endpoint
    ? endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`
    : "";
  const url = `https://api.openai.com/v1/files${path}`;

  logger.debug(`Making OpenAI Files API request: ${method} ${url}`, "API");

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

  const response = await fetch(url, {
    method,
    headers,
    body: options.body,
  });

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
      logger.error(`OpenAI API error: ${response.status}`, "API", errorData);
    } catch (err) {
      // Don't try to read response.text() after response.json() failed - body is already consumed
      logger.error(`Failed to parse error response as JSON`, "API");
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
  logger.debug("OpenAI API response", "API", {
    status: response.status,
    data: { id: data.id, object: data.object },
  });

  return data;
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
  // Handle endpoints with or without leading slash
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `https://api.openai.com/v1/vector_stores${path}`;

  logger.debug(
    `Making OpenAI Vector Store API request: ${method} ${url}`,
    "API"
  );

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

  const response = await fetch(url, {
    method,
    headers,
    body,
  });

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
      logger.error(`OpenAI API error: ${response.status}`, "API", errorData);
    } catch (err) {
      // Don't try to read response.text() after response.json() failed - body is already consumed
      logger.error(`Failed to parse error response as JSON`, "API");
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
  logger.debug("OpenAI API response", "API", {
    status: response.status,
    data: { id: data.id, object: data.object },
  });

  return data;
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
  // Handle endpoints with or without leading slash
  const path = endpoint
    ? endpoint.startsWith("/")
      ? endpoint
      : `/${endpoint}`
    : "";
  const url = `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files${path}`;

  logger.debug(
    `Making OpenAI Vector Store Files API request: ${method} ${url}`,
    "API"
  );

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

  const response = await fetch(url, {
    method,
    headers,
    body,
  });

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
      logger.error(`OpenAI API error: ${response.status}`, "API", errorData);
    } catch (err) {
      // Don't try to read response.text() after response.json() failed - body is already consumed
      logger.error(`Failed to parse error response as JSON`, "API");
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
  logger.debug("OpenAI API response", "API", {
    status: response.status,
    data: { id: data.id, object: data.object },
  });

  return data;
}
