/**
 * Tool handler service for processing OpenAI function calls
 */
import { FunctionCall, CalendlyInfo, Agent } from "./types.ts";
import * as logger from "./logger.ts";

/**
 * Process OpenAI function/tool calls in response
 */
export function processFunctionCalls(
  allFunctionCalls: FunctionCall[],
  responseId: string,
  agent?: Agent
): {
  additionalContent: string;
  calendlyInfo: CalendlyInfo | null;
  toolOutputs: Array<{
    tool_call_id: string;
    output: string;
  }>;
} {
  let additionalContent = "";
  let calendlyInfo: CalendlyInfo | null = null;
  const toolOutputsToSend: Array<{
    tool_call_id: string;
    output: string;
  }> = [];

  if (allFunctionCalls.length === 0) {
    return { additionalContent, calendlyInfo, toolOutputs: toolOutputsToSend };
  }

  logger.info(`Processing ${allFunctionCalls.length} function calls`, "TOOL");

  // Check if scheduling is enabled for this agent
  const schedulingEnabled = agent
    ? typeof agent.skills_scheduling === "object" &&
      agent.skills_scheduling !== null &&
      (agent.skills_scheduling as any).enabled === true
    : true; // If agent not provided, default to enabled to maintain backward compatibility

  for (const call of allFunctionCalls) {
    logger.debug(`Processing function call:`, "TOOL", {
      name: call.name,
      id: call.id || call.call_id,
      args: call.args || call.arguments,
    });

    // Store the call ID for responding later
    const callId = call.id || call.call_id;
    if (!callId) {
      logger.error(`No call ID found for function call: ${call.name}`, "TOOL");
      continue;
    }

    // COMMENTED OUT: Moving from function calling to direct tag instructions
    /*
    if (call.name === "Trigger_calendly") {
      // Skip processing Calendly calls if scheduling is disabled
      if (!schedulingEnabled) {
        logger.warn(
          `Received scheduling button request but scheduling is DISABLED for this agent. Ignoring the request.`,
          "CAL"
        );

        // Add a generic success response to prevent OpenAI API errors
        toolOutputsToSend.push({
          tool_call_id: callId,
          output: JSON.stringify({
            status: "error",
            message: "Scheduling is not enabled for this agent",
          }),
        });

        continue;
      }

      logger.info(
        `Received scheduling button request with text:`,
        "CAL",
        call.args?.button_text ||
          (call.arguments ? JSON.parse(call.arguments).button_text : null)
      );

      const args =
        call.args || (call.arguments ? JSON.parse(call.arguments) : {});
      const buttonText = args.button_text || "Schedule a meeting";
      logger.info(`Using button text: "${buttonText}"`, "CAL");

      // Add more detailed logs for debugging Calendly integration
      logger.debug(`Processing Trigger_calendly function call`, "CAL");
      logger.debug(`Call ID: ${callId}`, "CAL");
      logger.debug(`Response ID: ${responseId}`, "CAL");

      additionalContent += `\n\n<scheduling-widget>${buttonText}</scheduling-widget>`;
      logger.info(`Added scheduling widget tag to response`, "CAL");

      // Capture the IDs for frontend
      calendlyInfo = {
        tool_call_id: callId,
        response_id: responseId,
        button_text: buttonText,
      };

      logger.debug(
        `Created calendlyInfo:`,
        "CAL",
        JSON.stringify(calendlyInfo)
      );

      // Add tool output
      toolOutputsToSend.push({
        tool_call_id: callId,
        output: JSON.stringify({
          status: "success",
          message: "Scheduling widget displayed",
        }),
      });
    } else {
      // For any other function calls, add a generic success response
      logger.debug(
        `Adding generic tool output for unknown function: ${call.name}`,
        "TOOL"
      );
      toolOutputsToSend.push({
        tool_call_id: callId,
        output: JSON.stringify({
          status: "success",
          message: "Function processed",
        }),
      });
    }
    */

    // For any function calls, add a generic success response
    logger.debug(
      `Adding generic tool output for function: ${call.name}`,
      "TOOL"
    );
    toolOutputsToSend.push({
      tool_call_id: callId,
      output: JSON.stringify({
        status: "success",
        message: "Function processed",
      }),
    });
  }

  return { additionalContent, calendlyInfo, toolOutputs: toolOutputsToSend };
}

/**
 * Check if the user message contains a scheduling request when scheduling is disabled
 * This helps detect mismatches between AI responses and agent capabilities
 */
export function detectSchedulingRequest(
  lastUserMessage: { content: string },
  agent: Agent
): void {
  // Check if scheduling is disabled
  const schedulingEnabled =
    typeof agent.skills_scheduling === "object" &&
    agent.skills_scheduling !== null &&
    (agent.skills_scheduling as any).enabled === true;

  if (!schedulingEnabled) {
    // Check if message contains scheduling keywords
    const messageText = lastUserMessage.content.toLowerCase();
    const schedulingKeywords = [
      "book",
      "schedule",
      "appointment",
      "meeting",
      "slot",
      "calendar",
      "call",
      "booking",
    ];

    const containsSchedulingRequest = schedulingKeywords.some((keyword) =>
      messageText.includes(keyword)
    );

    if (containsSchedulingRequest) {
      logger.warn(
        "Scheduling request detected but scheduling is DISABLED for this agent",
        "CAL",
        {
          agent_id: agent.id,
          message_excerpt: lastUserMessage.content.substring(0, 50),
        }
      );
    }
  }
}

/**
 * Process web search calls from OpenAI response
 */
export function processWebSearch(webSearchCall: any): void {
  if (webSearchCall) {
    logger.info(
      `Web search was used in this response. Search ID: ${webSearchCall.id}`,
      "WEB"
    );
  }
}

/**
 * Get all function calls from OpenAI response
 */
export function extractFunctionCalls(data: any): FunctionCall[] {
  const assistantMessage = data.output?.find(
    (item: any) => item.type === "message" && item.role === "assistant"
  );

  // Get nested function calls (from assistant message content)
  const nestedFunctionCalls =
    assistantMessage?.content?.filter((c: any) => c.type === "function_call") ??
    [];

  // Get top-level function calls (direct in output array)
  const topLevelFunctionCalls = (data.output?.filter(
    (item: any) => item.type === "function_call"
  ) ?? []) as FunctionCall[];

  // Merge nested + top-level calls
  const allFunctionCalls = [...nestedFunctionCalls, ...topLevelFunctionCalls];
  logger.debug("Total function calls:", "TOOL", allFunctionCalls.length);

  return allFunctionCalls;
}
