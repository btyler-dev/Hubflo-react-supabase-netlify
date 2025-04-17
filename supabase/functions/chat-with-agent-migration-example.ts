// This is an example of migrating the chat-with-agent function to use the Responses API
// Following the standard in .cursor/rules/1001_openai_responses_api.mdc

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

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
    const requestBody = await req.json();

    // Extract the required parameters from the payload
    const {
      agent,
      messages,
      conversationId,
      isPublic = false,
      rules = [],
      knowledgeItems = [],
      previousResponseId = null,
      agentChatUser = null,
    } = requestBody;

    // Validate required parameters
    if (!agent || !agent.id || !messages || !messages.length) {
      console.error("Missing required parameters:", {
        agent_id: agent?.id,
        messages_provided: !!messages && messages.length > 0,
      });
      throw new Error("Missing required parameters: agent or messages");
    }

    // Log request details to help with debugging
    console.log("Processing chat request:", {
      agent_id: agent.id,
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length,
      organization: agent.organization_id ? "provided" : "not provided",
      rules_count: rules.length,
      knowledge_items_count: knowledgeItems.length,
    });

    // Extract the latest user message
    const lastUserMessage = messages.filter((m) => m.type === "user").pop();
    if (!lastUserMessage) {
      throw new Error("No user message found in the conversation");
    }

    // Build system message using all available context
    let systemMessage = "You are a helpful assistant.";

    // Add agent instructions if available
    if (agent.instructions) {
      systemMessage = agent.instructions;
    }

    // Add agent organization general instructions if available
    const orgInstructions =
      agent.organizations?.general_instructions ||
      agent.organization?.general_instructions;
    if (orgInstructions) {
      systemMessage += "\n\n" + orgInstructions;
    }

    // Add agent organization general restrictions if available
    const orgRestrictions =
      agent.organizations?.general_restrictions ||
      agent.organization?.general_restrictions;
    if (orgRestrictions) {
      systemMessage += "\n\n" + orgRestrictions;
    }

    // Add agent specific instructions
    if (agent.general_instructions) {
      systemMessage += "\n\n" + agent.general_instructions;
    }

    // Add agent specific restrictions
    if (agent.general_restrictions) {
      systemMessage += "\n\n" + agent.general_restrictions;
    }

    // Add tone of voice instruction
    const toneOfVoice =
      agent.tone_of_voice ||
      agent.organizations?.tone_of_voice ||
      agent.organization?.tone_of_voice;
    if (toneOfVoice) {
      // Mapping of tone of voice to descriptions
      const toneDescriptions: Record<string, string> = {
        formal:
          "Use a professional, formal tone. Avoid contractions, slang, or casual expressions. Be respectful and maintain proper etiquette.",
        casual:
          "Use a relaxed, conversational tone. Feel free to use contractions and common expressions. Be friendly and approachable.",
        friendly:
          "Be warm and personable. Use a positive, encouraging tone. Show empathy and support in your responses.",
        professional:
          "Maintain a business-appropriate tone that is helpful and clear. Be concise but thorough. Focus on providing value.",
        technical:
          "Use precise, technical language appropriate for a knowledgeable audience. Be accurate and detailed in explanations.",
      };

      // Get the appropriate description or default to the name
      let toneDescription =
        toneDescriptions[toneOfVoice] || `Use a ${toneOfVoice} tone`;

      systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
    }

    // Add response length instruction
    const responseLength =
      agent.response_length ||
      agent.organizations?.response_length ||
      agent.organization?.response_length;
    if (responseLength) {
      // Mapping of length preferences to descriptions
      const lengthDescriptions: Record<string, string> = {
        concise:
          "Keep responses brief and to the point, typically 1-2 short paragraphs. Focus on the most essential information.",
        moderate:
          "Provide moderately detailed responses, typically 2-3 paragraphs. Balance thoroughness with brevity.",
        detailed:
          "Give comprehensive responses that thoroughly address all aspects of the query, using multiple paragraphs as needed.",
      };

      // Get the appropriate description or default to the name
      let lengthDescription =
        lengthDescriptions[responseLength] ||
        `Use ${responseLength} response length`;

      systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
    }

    // Add knowledge context if available
    if (knowledgeItems && knowledgeItems.length > 0) {
      systemMessage +=
        "\n\nHere is some additional knowledge you should use to answer questions:\n";
      knowledgeItems.forEach((item, index) => {
        systemMessage += `\n--- Knowledge Item ${index + 1}: ${
          item.title || "Untitled"
        } ---\n`;
        systemMessage += item.content + "\n";
      });
    }

    // Add rules if available
    if (rules && rules.length > 0) {
      systemMessage += "\n\nHere are some rules you must follow:\n";
      rules.forEach((rule, index) => {
        systemMessage += `\n--- Rule ${index + 1} ---\n`;
        systemMessage += `When: ${rule.when_condition}\n`;
        systemMessage += `Then: ${rule.then_action}\n`;
      });
    }

    // Format messages for Responses API
    const formattedMessages = messages.map((message) => ({
      type: "message",
      role: message.type === "user" ? "user" : "assistant",
      content: message.content,
    }));

    console.log(
      `Sending request to OpenAI API with ${formattedMessages.length} messages`
    );

    // Define close conversation tool for OpenAI
    const closeConversationTool = {
      type: "function",
      name: "close_conversation",
      description:
        "Close the current conversation with a farewell message when the conversation has reached its natural conclusion",
      parameters: {
        type: "object",
        properties: {
          farewell_message: {
            type: "string",
            description: "A friendly farewell message to end the conversation",
          },
        },
        required: ["farewell_message"],
      },
    };

    // Prepare the OpenAI request body using Responses API format
    const openAIRequestBody = {
      model: "gpt-4o-mini",
      input: [
        {
          type: "message",
          role: "developer", // Use 'developer' role instead of 'system'
          content: systemMessage,
        },
        ...formattedMessages, // Already formatted above
      ],
      tools: [closeConversationTool],
      temperature: 0.7,
    };

    // Call OpenAI Responses API
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(openAIRequestBody),
    });

    // Check for HTTP errors in OpenAI response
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
        console.error("Parsed OpenAI error:", errorData);
      } catch (e) {
        console.error("Could not parse OpenAI error as JSON");
      }

      throw new Error(
        `OpenAI API error (${response.status}): ${
          errorData?.error?.message || response.statusText || "Unknown error"
        }`
      );
    }

    // Parse OpenAI response data using Responses API format
    const data = await response.json();

    // Find assistant message in output array
    const assistantMessage = data.output?.find(
      (item) => item.type === "message" && item.role === "assistant"
    );

    if (!assistantMessage) {
      throw new Error("No assistant message found in response");
    }

    // Extract text content from assistant message
    const textContent = assistantMessage.content?.find(
      (content) => content.type === "output_text"
    );

    // Extract function calls
    const functionCalls =
      assistantMessage.content?.filter(
        (content) => content.type === "function_call"
      ) || [];

    // Get the response content
    const responseContent = textContent?.text || "";

    // Get the response ID
    const responseId = data.id || null;

    // Track if conversation was closed
    let conversationClosed = false;
    let farewellMessage = "";

    // Process close_conversation function calls
    if (functionCalls.length > 0 && conversationId) {
      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

        if (supabaseUrl && supabaseKey) {
          console.log(`Processing ${functionCalls.length} function calls`);

          for (const call of functionCalls) {
            if (call.name === "close_conversation") {
              // In Responses API, args are already parsed as object
              farewellMessage =
                call.args.farewell_message ||
                "Thank you for chatting with me. Have a great day!";
              conversationClosed = true;

              console.log(
                `Closing conversation ${conversationId} with message: ${farewellMessage}`
              );

              // Update conversation state to 'completed'
              await fetch(
                `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
                {
                  method: "PATCH",
                  headers: {
                    apikey: supabaseKey,
                    Authorization: `Bearer ${supabaseKey}`,
                    "Content-Type": "application/json",
                    Prefer: "return=minimal",
                  },
                  body: JSON.stringify({
                    state: "completed",
                    updated_at: new Date().toISOString(),
                  }),
                }
              );

              break;
            }
          }
        }
      } catch (error) {
        console.error("Error processing function calls:", error);
      }
    }

    // Return the formatted response
    return new Response(
      JSON.stringify({
        response: responseContent,
        conversationId,
        responseId,
        conversationClosed,
        farewellMessage: conversationClosed ? farewellMessage : null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in chat-with-agent:", error);
    return new Response(
      JSON.stringify({ error: error.message || "An internal error occurred" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
