import { z } from "zod";

/**
 * Utility functions for interacting with OpenAI's Responses API
 * Follows best practices according to our cursor rule (1001_openai_responses_api)
 */

// Define common types
export type MessageRole = "user" | "assistant" | "developer";
export type MessageContent = string;

export interface OpenAIMessage {
  role: MessageRole;
  content: MessageContent;
}

export interface OpenAITool {
  type: "function";
  name: string;
  description: string;
  parameters: Record<string, any>;
}

export interface OpenAIResponsesOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  tools?: OpenAITool[];
  formatAsJson?: boolean;
  seed?: number;
}

const defaultOptions: OpenAIResponsesOptions = {
  model: "gpt-4o",
  temperature: 0.7,
  maxTokens: undefined,
  stream: false,
  tools: [],
  formatAsJson: false,
  seed: undefined,
};

/**
 * Creates a properly formatted request to the OpenAI Responses API
 * @param messages Array of messages to send to the API
 * @param systemMessage System message (as developer role)
 * @param options Configuration options
 * @returns Formatted request object
 */
export function createResponsesRequest(
  messages: OpenAIMessage[],
  systemMessage: string,
  options: OpenAIResponsesOptions = {}
): RequestInit {
  // Merge default options with provided options
  const mergedOptions = { ...defaultOptions, ...options };

  // Format the input messages
  const formattedMessages = [
    {
      type: "message",
      role: "developer",
      content: systemMessage,
    },
    ...messages.map((message) => ({
      type: "message",
      role: message.role,
      content: message.content,
    })),
  ];

  // Build the request body
  const requestBody: Record<string, any> = {
    model: mergedOptions.model,
    input: formattedMessages,
    temperature: mergedOptions.temperature,
    stream: mergedOptions.stream,
  };

  // Add max tokens if specified
  if (mergedOptions.maxTokens) {
    requestBody.max_tokens = mergedOptions.maxTokens;
  }

  // Add seed if specified
  if (mergedOptions.seed !== undefined) {
    requestBody.seed = mergedOptions.seed;
  }

  // Add tools if provided
  if (mergedOptions.tools && mergedOptions.tools.length > 0) {
    requestBody.tools = mergedOptions.tools;
  }

  // Set output format
  if (mergedOptions.formatAsJson) {
    requestBody.text = {
      format: {
        type: "json",
      },
    };
  }

  // Return the complete request object
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Note: Authorization header must be added by the caller with their API key
    },
    body: JSON.stringify(requestBody),
  };
}

/**
 * Parse a response from the OpenAI Responses API
 * @param responseData The JSON response from the API
 * @returns The extracted assistant content and function calls
 */
export function parseResponsesAPIResponse(responseData: any) {
  // Find the assistant message
  const assistantMessage = responseData.output?.find(
    (item: any) => item.type === "message" && item.role === "assistant"
  );

  if (!assistantMessage) {
    throw new Error("No assistant message found in the response");
  }

  // Extract text content
  const textContent = assistantMessage.content?.find(
    (content: any) => content.type === "output_text"
  );

  // Extract function calls
  const functionCalls =
    assistantMessage.content?.filter(
      (content: any) => content.type === "function_call"
    ) || [];

  // Return structured response
  return {
    assistantContent: textContent?.text || "",
    functionCalls: functionCalls.map((call: any) => ({
      name: call.name,
      args: call.args || {},
    })),
    rawResponse: responseData,
  };
}

/**
 * Make a request to the OpenAI Responses API and parse the response
 * @param apiKey OpenAI API key
 * @param messages Array of messages
 * @param systemMessage System message (as developer role)
 * @param options Configuration options
 * @returns Parsed response
 */
export async function callOpenAIResponses(
  apiKey: string,
  messages: OpenAIMessage[],
  systemMessage: string,
  options: OpenAIResponsesOptions = {}
) {
  try {
    // Create the request
    const requestInit = createResponsesRequest(
      messages,
      systemMessage,
      options
    );

    // Add the API key
    const headers = {
      ...requestInit.headers,
      Authorization: `Bearer ${apiKey}`,
    };

    // Make the request
    const response = await fetch("https://api.openai.com/v1/responses", {
      ...requestInit,
      headers,
    });

    // Check for HTTP errors
    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        "OpenAI API HTTP error:",
        response.status,
        response.statusText
      );
      console.error("OpenAI API error response:", errorText);

      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        // If not JSON, use the text directly
        errorData = { error: errorText };
      }

      throw new Error(
        `OpenAI API error (${response.status}): ${
          errorData?.error?.message || response.statusText || "Unknown error"
        }`
      );
    }

    // Parse the response
    const data = await response.json();
    return parseResponsesAPIResponse(data);
  } catch (error) {
    console.error("Error calling OpenAI Responses API:", error);
    throw error;
  }
}

/**
 * Creates a tool definition for function calling
 * @param name Function name
 * @param description Function description
 * @param parametersSchema Zod schema for function parameters
 * @returns Properly formatted tool object
 */
export function createTool(
  name: string,
  description: string,
  parametersSchema: z.ZodObject<any>
): OpenAITool {
  // Convert Zod schema to JSON Schema
  const jsonSchema = parametersSchema.shape;

  // Extract required fields
  const required = Object.entries(jsonSchema)
    .filter(([_, schema]) => !(schema as any).isOptional())
    .map(([key]) => key);

  // Format properties for OpenAI
  const properties: Record<string, any> = {};
  Object.entries(jsonSchema).forEach(([key, schema]) => {
    const zodSchema = schema as any;

    // Basic type mapping
    let property: Record<string, any> = {
      type: "string",
    };

    if (zodSchema._def?.typeName === "ZodNumber") {
      property.type = "number";
    } else if (zodSchema._def?.typeName === "ZodBoolean") {
      property.type = "boolean";
    } else if (zodSchema._def?.typeName === "ZodArray") {
      property.type = "array";
      // Add items type if possible
      if (zodSchema._def?.innerType?._def?.typeName === "ZodString") {
        property.items = { type: "string" };
      } else if (zodSchema._def?.innerType?._def?.typeName === "ZodNumber") {
        property.items = { type: "number" };
      } else {
        property.items = { type: "object" };
      }
    } else if (zodSchema._def?.typeName === "ZodObject") {
      property.type = "object";
      // For nested objects, we'd need recursion which is beyond this example
    }

    // Add description if available
    if (zodSchema._def?.description) {
      property.description = zodSchema._def.description;
    }

    properties[key] = property;
  });

  return {
    type: "function",
    name,
    description,
    parameters: {
      type: "object",
      properties,
      required: required.length > 0 ? required : undefined,
    },
  };
}

/**
 * Example usage:
 *
 * // Define a tool schema
 * const closeConversationSchema = z.object({
 *   farewell_message: z.string().describe("A friendly farewell message")
 * });
 *
 * // Create the tool
 * const closeConversationTool = createTool(
 *   "close_conversation",
 *   "Close the current conversation with a farewell message",
 *   closeConversationSchema
 * );
 *
 * // Make a request
 * const response = await callOpenAIResponses(
 *   API_KEY,
 *   [{ role: "user", content: "Hello!" }],
 *   "You are a helpful assistant.",
 *   { tools: [closeConversationTool] }
 * );
 *
 * // Handle the response
 * console.log(response.assistantContent);
 *
 * if (response.functionCalls.length > 0) {
 *   const call = response.functionCalls[0];
 *   if (call.name === "close_conversation") {
 *     console.log("Closing conversation with message:", call.args.farewell_message);
 *   }
 * }
 */
