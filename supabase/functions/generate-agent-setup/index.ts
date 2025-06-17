import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

interface AgentSetupInput {
  customPrompt: string;
  userInstructions: string;
  industry: string;
  persona: {
    clientFacingDescription: string;
    internalDescription: string;
  };
}

interface AgentSetupOutput {
  welcomeMessage: string;
  conversationStarters: string[];
  thankYouMessage: string;
  instructions: string;
  restrictions: string;
  questions: Array<{
    label: string;
    answerType: string;
    instructions: string;
    isRequired: boolean;
  }>;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAIApiKey) {
      return errorResponse({
        fileName: "generate-agent-setup/index.ts",
        functionName: "handler",
        status: 500,
        details: "OpenAI API key is not configured",
      });
    }

    // Parse request body
    let requestBody: AgentSetupInput;
    try {
      requestBody = await req.json();
    } catch (e) {
      return errorResponse({
        fileName: "generate-agent-setup/index.ts",
        functionName: "handler",
        status: 400,
        details: "Invalid request format",
      });
    }

    const { customPrompt, userInstructions, industry, persona } = requestBody;

    // Validate required parameters
    if (!customPrompt || !userInstructions || !industry || !persona) {
      return errorResponse({
        fileName: "generate-agent-setup/index.ts",
        functionName: "handler",
        status: 400,
        details:
          "Missing required parameters: customPrompt, userInstructions, industry, or persona",
      });
    }

    console.log("Processing agent generation request:", {
      industry,
      customPrompt_length: customPrompt.length,
      userInstructions_length: userInstructions.length,
    });

    // Build the system prompt
    const systemPrompt = `
You are an AI agent creation assistant. Your task is to generate an appropriate setup for an AI agent based on the information provided.

The agent will be used as a ${industry} assistant with the following persona:
- Client facing description: ${persona.clientFacingDescription}
- Internal description: ${persona.internalDescription}

The user has provided the following instructions for what they want the agent to do:
${userInstructions}

Additional custom prompt from the user:
${customPrompt}

Please analyze this information and generate a setup for the agent by calling the generate_ai_agent_setup function.
Be thoughtful about the agent's purpose, tone, and how it will interact with users.

Your function call should include:
1. A welcoming message that sets the right tone and expectations
2. 2-3 conversation starters (keep them very brief)
3. A thank you message for after interactions
4. Detailed instructions for the agent (this is the most important part)
5. Any restrictions the agent should follow
6. A set of questions the agent should ask users to gather necessary information (IMPORTANT: always include at least 2-3 relevant questions)

IMPORTANT NOTE: Questions are a critical part of the agent setup. You MUST provide at least 2-3 relevant questions that the agent should ask to gather information from users. Each question should have:
- label: A clear title for the question
- answerType: The type of input expected (text, number, dropdown, etc.)
- instructions: Guidelines for answering the question
- isRequired: Whether the question must be answered (true/false)
- options: If answerType is "dropdown", provide a comma-separated list of options (e.g., "Small,Medium,Large")

Examples of dropdown questions:
1. A question asking for company size might have options like "1-10 employees,11-50 employees,51-200 employees,201+ employees"
2. A question about service preferences might have options like "Basic package,Standard package,Premium package"
`;

    // Define the function for OpenAI to call
    const tools = [
      {
        type: "function",
        name: "generate_ai_agent_setup",
        description:
          "Generate a complete setup for an AI agent based on user requirements",
        parameters: {
          type: "object",
          properties: {
            welcomeMessage: {
              type: "string",
              description:
                "A welcoming message to display to users when they first interact with the agent",
            },
            conversationStarters: {
              type: "array",
              description:
                "2-3 very short conversation starter suggestions for users (keep these brief)",
              items: {
                type: "string",
              },
              maxItems: 3,
            },
            thankYouMessage: {
              type: "string",
              description:
                "A thank you message to display after interactions are complete",
            },
            instructions: {
              type: "string",
              description:
                "Detailed instructions for how the agent should behave, what it should do, and how it should respond",
            },
            restrictions: {
              type: "string",
              description:
                "Restrictions or limitations for the agent (what it should not do or discuss)",
            },
            questions: {
              type: "array",
              description:
                "Questions the agent should ask users to gather necessary information",
              items: {
                type: "object",
                properties: {
                  label: {
                    type: "string",
                    description: "Label or title of the question",
                  },
                  answerType: {
                    type: "string",
                    description:
                      "Type of answer expected (text, options, number, etc.)",
                  },
                  instructions: {
                    type: "string",
                    description: "Instructions for answering the question",
                  },
                  isRequired: {
                    type: "boolean",
                    description: "Whether this question must be answered",
                  },
                  options: {
                    type: "string",
                    description:
                      "Options, separated by a comma, in case the question type is a dropdown only.",
                  },
                },
                required: ["label", "answerType", "isRequired"],
              },
            },
          },
          required: [
            "welcomeMessage",
            "conversationStarters",
            "thankYouMessage",
            "instructions",
            "restrictions",
            "questions",
          ],
        },
      },
    ];

    // Call OpenAI API with the Responses API
    console.log("Making request to OpenAI API");
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAIApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        input: [
          {
            type: "message",
            role: "system",
            content: systemPrompt,
          },
          {
            type: "message",
            role: "user",
            content:
              "Please help me set up an AI agent for my business. Generate appropriate settings based on the information provided. Make sure to include at least 2-3 relevant questions that the agent should ask users to gather information.",
          },
        ],
        tools: tools,
        tool_choice: "auto",
      }),
    });

    if (!response.ok) {
      return errorResponse({
        fileName: "generate-agent-setup/index.ts",
        functionName: "handler",
        status: response.status,
        details: await response.text(),
      });
    }

    // Parse the response
    const responseData = await response.json();
    console.log("OpenAI response received");
    console.log(
      "Response data structure:",
      JSON.stringify({
        id: responseData.id,
        model: responseData.model,
        has_output: !!responseData.output,
        output_length: responseData.output ? responseData.output.length : 0,
      }),
    );

    // Log detailed output structure
    if (responseData.output && Array.isArray(responseData.output)) {
      console.log("Output items:", responseData.output.length);
      responseData.output.forEach((item, index) => {
        console.log(
          `Output[${index}]: type=${item.type}, role=${item.role || "none"}`,
        );
        if (item.content) {
          if (Array.isArray(item.content)) {
            console.log(`  Content items: ${item.content.length}`);
            item.content.forEach((contentItem, i) => {
              console.log(`    Content[${i}]: type=${contentItem.type}`);
            });
          } else {
            console.log(`  Content: ${typeof item.content}`);
          }
        }
      });
    } else {
      console.log("Output is not an array or is missing");
    }

    // First try to find a direct function call in the output array (newer format)
    let functionCall = responseData.output?.find(
      (item) => item.type === "function_call",
    );

    if (functionCall) {
      console.log(
        "Found direct function call in output array:",
        functionCall.name,
      );
    } else {
      // Fall back to the older format (function call inside assistant message)
      const assistantMessage = responseData.output?.find(
        (item) => item.type === "message" && item.role === "assistant",
      );

      if (!assistantMessage) {
        console.error(
          "No assistant message found. Full response:",
          JSON.stringify(responseData),
        );
        throw new Error("No assistant message found in response");
      }

      console.log(
        "Assistant message found:",
        JSON.stringify({
          type: assistantMessage.type,
          role: assistantMessage.role,
          content_type: Array.isArray(assistantMessage.content)
            ? "array"
            : typeof assistantMessage.content,
          content_length: Array.isArray(assistantMessage.content)
            ? assistantMessage.content.length
            : "n/a",
        }),
      );

      functionCall = assistantMessage.content?.find(
        (content) => content.type === "function_call",
      );
    }

    if (!functionCall || functionCall.name !== "generate_ai_agent_setup") {
      console.error(
        "Function call not found or invalid:",
        functionCall ? `name=${functionCall.name}` : "undefined",
      );
      throw new Error("Expected function call not found in response");
    }

    // Parse the function arguments - handle both formats
    let agentSetup: AgentSetupOutput;
    if (typeof functionCall.arguments === "string") {
      // Direct function call format (new)
      console.log(
        "FULL FUNCTION CALL ARGS (JSON string format):",
        functionCall.arguments,
      );
      agentSetup = JSON.parse(functionCall.arguments);

      // Store this function call for debugging
      try {
        // Store important debug info in a temporary Deno.env variable
        // This data will be available until the next deployment
        Deno.env.set("LAST_FUNCTION_CALL", functionCall.arguments);
        Deno.env.set("LAST_FUNCTION_CALL_TIME", new Date().toISOString());
      } catch (storeError) {
        console.error("Failed to store function call:", storeError);
      }
    } else {
      // Nested function call format (old)
      console.log(
        "FULL FUNCTION CALL ARGS (object format):",
        JSON.stringify(functionCall.arguments, null, 2),
      );
      agentSetup = functionCall.arguments;

      // Store this function call for debugging
      try {
        // Store important debug info in a temporary Deno.env variable
        // This data will be available until the next deployment
        Deno.env.set(
          "LAST_FUNCTION_CALL",
          JSON.stringify(functionCall.arguments),
        );
        Deno.env.set("LAST_FUNCTION_CALL_TIME", new Date().toISOString());
      } catch (storeError) {
        console.error("Failed to store function call:", storeError);
      }
    }

    console.log("Agent setup generated successfully");
    console.log(
      "Generated agent setup data:",
      JSON.stringify({
        has_welcome_message: !!agentSetup.welcomeMessage,
        welcome_message_length: agentSetup.welcomeMessage?.length || 0,
        starters_count: agentSetup.conversationStarters?.length || 0,
        has_thank_you: !!agentSetup.thankYouMessage,
        has_instructions: !!agentSetup.instructions,
        instructions_length: agentSetup.instructions?.length || 0,
        has_restrictions: !!agentSetup.restrictions,
        has_questions: !!agentSetup.questions,
        questions_count: agentSetup.questions?.length || 0,
      }),
    );

    // If we don't have questions, add empty questions array
    if (!agentSetup.questions) {
      console.log(
        "WARNING: No questions found in agent setup, adding empty array",
      );
      agentSetup.questions = [];
    }

    // Return the generated agent setup
    return new Response(
      JSON.stringify({
        success: true,
        data: agentSetup,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    return errorResponse({
      fileName: "generate-agent-setup/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
