import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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
      console.error("Missing OpenAI API key in environment variables");
      throw new Error("OpenAI API key is not configured");
    }

    // Parse request body
    let requestBody: AgentSetupInput;
    try {
      requestBody = await req.json();
    } catch (e) {
      console.error("Failed to parse request body:", e);
      throw new Error("Invalid request format: " + e.message);
    }

    const { customPrompt, userInstructions, industry, persona } = requestBody;

    // Validate required parameters
    if (!customPrompt || !userInstructions || !industry || !persona) {
      console.error("Missing required parameters");
      throw new Error("Missing required parameters: customPrompt, userInstructions, industry, or persona");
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
6. A set of questions the agent should ask users to gather necessary information
`;

    // Define the function for OpenAI to call
    const tools = [
      {
        type: "function",
        name: "generate_ai_agent_setup",
        description: "Generate a complete setup for an AI agent based on user requirements",
        parameters: {
          type: "object",
          properties: {
            welcomeMessage: {
              type: "string",
              description: "A welcoming message to display to users when they first interact with the agent"
            },
            conversationStarters: {
              type: "array",
              description: "2-3 very short conversation starter suggestions for users (keep these brief)",
              items: {
                type: "string"
              },
              maxItems: 3
            },
            thankYouMessage: {
              type: "string",
              description: "A thank you message to display after interactions are complete"
            },
            instructions: {
              type: "string",
              description: "Detailed instructions for how the agent should behave, what it should do, and how it should respond"
            },
            restrictions: {
              type: "string",
              description: "Restrictions or limitations for the agent (what it should not do or discuss)"
            },
            questions: {
              type: "array",
              description: "Questions the agent should ask users to gather necessary information",
              items: {
                type: "object",
                properties: {
                  label: {
                    type: "string",
                    description: "Label or title of the question"
                  },
                  answerType: {
                    type: "string",
                    description: "Type of answer expected (text, options, number, etc.)"
                  },
                  instructions: {
                    type: "string",
                    description: "Instructions for answering the question"
                  },
                  isRequired: {
                    type: "boolean",
                    description: "Whether this question must be answered"
                  }
                },
                required: ["label", "answerType", "isRequired"]
              }
            }
          },
          required: ["welcomeMessage", "conversationStarters", "thankYouMessage", "instructions", "restrictions", "questions"]
        }
      }
    ];

    // Call OpenAI API with the Responses API
    console.log("Making request to OpenAI API");
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${openAIApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        input: [
          {
            type: "message",
            role: "system",
            content: systemPrompt
          },
          {
            type: "message",
            role: "user",
            content: "Please help me set up an AI agent for my business. Generate appropriate settings based on the information provided."
          }
        ],
        tools: tools,
        tool_choice: "auto"
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`OpenAI API error: ${response.status} - ${errorText}`);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    // Parse the response
    const responseData = await response.json();
    console.log("OpenAI response received");
    console.log("Response data structure:", JSON.stringify({
      id: responseData.id,
      model: responseData.model,
      has_output: !!responseData.output,
      output_length: responseData.output ? responseData.output.length : 0
    }));

    // Log detailed output structure
    if (responseData.output && Array.isArray(responseData.output)) {
      console.log("Output items:", responseData.output.length);
      responseData.output.forEach((item, index) => {
        console.log(`Output[${index}]: type=${item.type}, role=${item.role || 'none'}`);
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
      (item) => item.type === "function_call"
    );

    if (functionCall) {
      console.log("Found direct function call in output array:", functionCall.name);
    } else {
      // Fall back to the older format (function call inside assistant message)
      const assistantMessage = responseData.output?.find(
        (item) => item.type === "message" && item.role === "assistant"
      );

      if (!assistantMessage) {
        console.error("No assistant message found. Full response:", JSON.stringify(responseData));
        throw new Error("No assistant message found in response");
      }

      console.log("Assistant message found:", JSON.stringify({
        type: assistantMessage.type,
        role: assistantMessage.role,
        content_type: Array.isArray(assistantMessage.content) ? "array" : typeof assistantMessage.content,
        content_length: Array.isArray(assistantMessage.content) ? assistantMessage.content.length : "n/a"
      }));

      functionCall = assistantMessage.content?.find(
        (content) => content.type === "function_call"
      );
    }

    if (!functionCall || functionCall.name !== "generate_ai_agent_setup") {
      console.error("Function call not found or invalid:", 
        functionCall ? `name=${functionCall.name}` : "undefined");
      throw new Error("Expected function call not found in response");
    }

    // Parse the function arguments - handle both formats
    let agentSetup: AgentSetupOutput;
    if (typeof functionCall.arguments === 'string') {
      // Direct function call format (new)
      agentSetup = JSON.parse(functionCall.arguments);
    } else {
      // Nested function call format (old)
      agentSetup = functionCall.arguments;
    }

    console.log("Agent setup generated successfully");

    // Return the generated agent setup
    return new Response(
      JSON.stringify({
        success: true,
        data: agentSetup
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in generate-agent-setup function:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "An unexpected error occurred",
        timestamp: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
}); 