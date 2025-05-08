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
    let requestBody;
    try {
      requestBody = await req.json();
    } catch (e) {
      console.error("Failed to parse request body:", e);
      throw new Error("Invalid request format: " + e.message);
    }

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
    /*
    console.log("Processing chat request:", {
      agent_id: agent.id,
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length,
      organization: agent.organization_id ? "provided" : "not provided",
      rules_count: rules.length,
      knowledge_items_count: knowledgeItems.length,
    });
    */

    // Extract the latest user message
    const lastUserMessage = messages.filter((m) => m.type === "user").pop();
    if (!lastUserMessage) {
      throw new Error("No user message found in the conversation");
    }

    // Build system message
    let systemMessage = "You are a helpful assistant.";

    // Add agent instructions if available
    if (agent.instructions) {
      systemMessage = agent.instructions;
    }

    // Add user information if authenticated
    if (agentChatUser) {
      let userInfo = `\n\n--- USER INFORMATION ---\nYou're chatting with ${agentChatUser.name || "Anonymous"}`;
      
      // Add email if available
      if (agentChatUser.email) {
        userInfo += ` (${agentChatUser.email}`;
        
        // Add phone if available
        if (agentChatUser.phone) {
          userInfo += ` - ${agentChatUser.phone}`;
        }
        
        userInfo += `)`;
      }
      
      systemMessage += userInfo;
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
      // Get the detailed tone of voice description
      let toneDescription;

      if (agent.tone_of_voice_description) {
        toneDescription = agent.tone_of_voice_description;
      } else if (agent.organizations?.tone_of_voice_description) {
        toneDescription = agent.organizations.tone_of_voice_description;
      } else if (agent.organization?.tone_of_voice_description) {
        toneDescription = agent.organization.tone_of_voice_description;
      } else {
        // Fallback descriptions based on tone name
        const toneDescriptions = {
          Professional:
            "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes.",
          Friendly:
            "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague.",
          Casual:
            "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful.",
          Technical:
            "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information.",
          Empathetic:
            "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions.",
        };
        toneDescription =
          toneDescriptions[toneOfVoice as keyof typeof toneDescriptions] ||
          `Use a ${toneOfVoice} tone of voice`;
      }

      systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
    }

    // Add response length instruction
    const responseLength =
      agent.response_length ||
      agent.organizations?.response_length ||
      agent.organization?.response_length;
    if (responseLength) {
      // Get the detailed response length description
      let lengthDescription;

      if (agent.response_length_description) {
        lengthDescription = agent.response_length_description;
      } else if (agent.organizations?.response_length_description) {
        lengthDescription = agent.organizations.response_length_description;
      } else if (agent.organization?.response_length_description) {
        lengthDescription = agent.organization.response_length_description;
      } else {
        // Fallback descriptions based on length name
        const lengthDescriptions = {
          Balanced:
            "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity.",
          Concise:
            "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers.",
          Detailed:
            "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful.",
          Minimal:
            "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information.",
          Comprehensive:
            "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity.",
        };
        lengthDescription =
          lengthDescriptions[
            responseLength as keyof typeof lengthDescriptions
          ] || `Use ${responseLength} response length`;
      }

      systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
    }

    // ------------------------------------------------------------
    // Define tools for OpenAI Responses API
    // ------------------------------------------------------------

    const tools: any[] = [
      // Commenting out close_conversation function to avoid issues with new model
      /*
      {
        type: "function",
        name: "close_conversation",
        description:
          "Close the current conversation with a farewell message when the conversation has reached its natural conclusion",
        parameters: {
          type: "object",
          properties: {
            farewell_message: {
              type: "string",
              description:
                "A friendly farewell message to end the conversation",
            },
          },
          required: ["farewell_message"],
        },
      },
      */
    ];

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

    // Fetch form fields for this agent to inform the AI about what information to collect
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    // console.log(
    //   `[DEBUG-FORM-FIELDS] Attempting to fetch form fields for agent ${agent.id}`
    // );

    if (supabaseUrl && supabaseKey) {
      try {
        const formFieldsResponse = await fetch(
          `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agent.id}&field_type=eq.in_conversation&order=position.asc`,
          {
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
            },
          }
        );

        if (formFieldsResponse.ok) {
          const formFields = await formFieldsResponse.json();
          // console.log(
          //   `[DEBUG-FORM-FIELDS] Fetched ${
          //     formFields?.length || 0
          //   } form fields for agent ${agent.id}`
          // );

          if (formFields && formFields.length > 0) {
            const requiredFields = formFields.filter((f) => f.is_required);
            // console.log(
            //   `[DEBUG-FORM-FIELDS] Found ${requiredFields.length} required fields`
            // );
            // console.log(
            //   `[DEBUG-FORM-FIELDS] Field details:`,
            //   JSON.stringify(
            //     formFields.map((f) => ({
            //       id: f.id,
            //       title: f.title,
            //       is_required: f.is_required,
            //     })),
            //     null,
            //     2
            //   )
            // );

            systemMessage += "\n\n--- FORM FIELDS TO COLLECT ---\n";
            systemMessage +=
              "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";

            formFields.forEach((field, index) => {
              systemMessage += `${index + 1}. ${field.title}${
                field.is_required ? " (REQUIRED)" : " (Optional)"
              }: ${field.field_key || field.id}\n`;
              if (field.description) {
                systemMessage += `   Description: ${field.description}\n`;
              }
              // console.log(
              //   `[DEBUG-FORM-FIELDS] Added field to AI instructions: ${
              //     field.title
              //   } (${field.field_key || field.id})`
              // );
            });

            if (requiredFields.length > 0) {
              systemMessage +=
                "\nIMPORTANT: You MUST collect all the REQUIRED fields before ending the conversation. Continue the conversation until you have gathered all required information, but do so in a natural conversational way. If the user tries to end the conversation before providing all required fields, politely ask for the missing information.\n";
              // console.log(
              //   `[DEBUG-FORM-FIELDS] Added required fields instruction to AI`
              // );
            }
          } else {
            // console.log(
            //   `[DEBUG-FORM-FIELDS] No form fields found for agent ${agent.id}`
            // );
          }
        } else {
          // console.error(
          //   `[DEBUG-FORM-FIELDS] Failed to fetch form fields: ${await formFieldsResponse.text()}`
          // );
        }
      } catch (err) {
        console.error("[DEBUG-FORM-FIELDS] Error fetching form fields:", err);
      }
    } else {
      console.error(
        "[DEBUG-FORM-FIELDS] Missing Supabase credentials for form fields fetch"
      );
    }

    // Add instructions for providing follow-up suggestions
    systemMessage +=
      "\n\nAfter providing your main answer, suggest up to 3 follow-up questions or topics that the user might want to explore next. Wrap each follow-up suggestion in <f> tags. For example: '<f>What are your hours?</f>', '<f>Do you offer delivery?</f>'. Keep your follow-up suggestions concise and relevant to the preceding conversation.";

    // Add instructions for conversation closing and the Submit & Close button
    systemMessage += "\n\n--- CONVERSATION MANAGEMENT ---\n";
    // Commenting out close_conversation function instructions
    /*
    systemMessage +=
      "You have the ability and responsibility to close conversations when they've reached a natural conclusion. To close a conversation, use the close_conversation function with an appropriate farewell message. Close the conversation when:";
    systemMessage += "\n1. The user's inquiry has been fully addressed";
    systemMessage += "\n2. The conversation has reached a natural conclusion";
    systemMessage +=
      "\n3. The user has indicated they have no further questions";
    systemMessage +=
      "\n4. You've provided a final response with a clear conclusion";
    systemMessage +=
      "\n5. You have collected ALL required form fields (if any)";
    systemMessage +=
      "\nAfter providing a farewell message that indicates the conversation is ending, ALWAYS use the close_conversation function.";
    */
    // Replace with simplified instructions
    systemMessage +=
      "When the conversation has reached its natural conclusion and you want to end it, include a friendly farewell message.";
    systemMessage +=
      "\n\nWhen you are ready to close the conversation in the next interaction or believe the conversation is nearing its conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation. Do not explain what the button does, simply include the text marker at the end of your message when the conversation is ready to conclude.";

    systemMessage +=
      "\n\n--- DATABASE STRUCTURE NOTE ---\n" +
      "When this conversation is saved to the database, your messages will be stored with sender_type='ai' " +
      "and user messages with sender_type='user'. When the conversation is completed, a separate process will " +
      "extract the form fields information and store it for further processing. This extraction process " +
      "relies on your clear, consistent responses to user queries.";

    // Check if organization has a vector store for document search
    let vectorStoreId = null;
    if (agent.organization_id && supabaseUrl && supabaseKey) {
      try {
        // Query vector_store_mappings table to get the vector store ID
        const vectorStoreResponse = await fetch(
          `${supabaseUrl}/rest/v1/vector_store_mappings?organization_id=eq.${agent.organization_id}&select=vector_store_id`,
          {
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
            },
          }
        );

        if (vectorStoreResponse.ok) {
          const vectorStoreData = await vectorStoreResponse.json();
          if (vectorStoreData && vectorStoreData.length > 0) {
            vectorStoreId = vectorStoreData[0].vector_store_id;
            console.log(`[DEBUG-RAG] Found vector store ID: ${vectorStoreId}`);
          }
        }
      } catch (error) {
        console.error("[DEBUG-RAG] Error fetching vector store ID:", error);
      }
    }

    // Add built-in file_search tool if vector store ID was found
    if (vectorStoreId) {
      tools.push({
        type: "file_search",
        vector_store_ids: [vectorStoreId],
      });

      console.log("[DEBUG-RAG] Added built-in file_search capability");
    }

    // Check if web search is enabled for this agent
    if (agent.allow_web_search === "enabled") {
      // Add the web-search tool based on OpenAI documentation
      console.log(
        `[DEBUG-WEB-SEARCH] Enabling web search for agent ${agent.id}`
      );
      tools.push({
        type: "web_search_preview",
        search_context_size: "medium", // Available options: high, medium, low
      } as any); // Type assertion to avoid TypeScript errors

      // Add instructions for web search citations to the system message
      systemMessage += "\n\n--- WEB SEARCH CAPABILITY ---\n";
      systemMessage +=
        "You have the ability to search the web for current information when necessary. When citing information from web searches, please:";
      systemMessage +=
        "\n1. Include the source URL as an inline citation (e.g., [source: example.com])";
      systemMessage +=
        "\n2. Only search for factual information that requires up-to-date data";
      systemMessage +=
        "\n3. Be transparent when information comes from web search versus your general knowledge";
      systemMessage += "\n4. Properly attribute quoted content to its source";
    }

    // Prepare messages for OpenAI Responses API
    const formattedMessages = messages.map((message) => ({
      role: message.type === "user" ? "user" : "assistant",
      content: message.content,
    }));

    console.log(
      `Sending request to OpenAI API with ${formattedMessages.length} messages`
    );

    // Build request body for OpenAI Responses API
    const openAIRequestBody: Record<string, unknown> = {
      model: "gpt-4.1-mini-2025-04-14",
      input: [
        { type: "message", role: "system", content: systemMessage },
        ...formattedMessages.map((m) => ({
          type: "message",
          role: m.role,
          content: m.content,
        })),
      ],
      tools,
      tool_choice: "auto",
      temperature: 0.1,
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
    let data;
    try {
      data = await response.json();
      console.log("OpenAI API response received successfully");
    } catch (e) {
      console.error("Failed to parse OpenAI response:", e);
      throw new Error("Failed to parse OpenAI response: " + e.message);
    }

    // Find assistant message in output array
    const assistantMessage = data.output?.find(
      (item) => item.type === "message" && item.role === "assistant"
    );

    // Find web search calls if any
    const webSearchCall = data.output?.find(
      (item) => item.type === "web_search_call"
    );

    // Log web search usage if found
    if (webSearchCall) {
      console.log(
        `[DEBUG-WEB-SEARCH] Web search was used in this response. Search ID: ${webSearchCall.id}`
      );
    }

    if (!assistantMessage) {
      console.error("No assistant message found in response. Response data:", JSON.stringify(data.output));
      // Instead of throwing an error, create a default response
      return new Response(
        JSON.stringify({
          response: "I'm sorry, but I couldn't generate a proper response. Please try again.",
          conversation_id: conversationId,
          responseId: data.id || null,
          usage: data.usage ? {
            prompt_tokens: data.usage.prompt_tokens,
            completion_tokens: data.usage.completion_tokens,
            total_tokens: data.usage.total_tokens,
          } : null,
          conversationState: "open",
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Extract text content from assistant message
    const textContent = assistantMessage.content?.find(
      (content) => content.type === "output_text"
    );

    // Extract any URL citations from annotations
    const annotations = textContent?.annotations || [];

    // Process annotations (will be used for future UI enhancements)
    const urlCitations = annotations
      .filter((annotation) => annotation.type === "url_citation")
      .map((citation) => ({
        url: citation.url,
        title: citation.title,
        startIndex: citation.start_index,
        endIndex: citation.end_index,
      }));

    // Log citations if found
    if (urlCitations.length > 0) {
      console.log(
        `[DEBUG-WEB-SEARCH] Found ${urlCitations.length} URL citations in the response`
      );
      urlCitations.forEach((citation, index) => {
        console.log(
          `[DEBUG-WEB-SEARCH] Citation ${index + 1}: ${citation.title} - ${
            citation.url
          }`
        );
      });
    }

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

    // Process tool calls
    if (functionCalls.length > 0 && conversationId) {
      // Comment out function call processing since we removed the function definition
      /*
      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

        if (supabaseUrl && supabaseKey) {
          console.log(
            `[DEBUG-FORM-FIELDS] Processing ${functionCalls.length} function calls`
          );

          for (const call of functionCalls) {
            // Handle close_conversation function calls
            if (call.name === "close_conversation") {
              farewellMessage =
                call.args.farewell_message ||
                "Thank you for chatting with me. Have a great day!";
              conversationClosed = true;

              console.log(
                `[DEBUG-FORM-FIELDS] Closing conversation ${conversationId} with message: ${farewellMessage}`
              );

              // Update conversation state to 'completed'
              console.log(
                `[DEBUG-FORM-FIELDS] Updating conversation state to 'completed' to trigger form field extraction`
              );
              const updateResponse = await fetch(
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

              if (!updateResponse.ok) {
                console.error(
                  `[DEBUG-FORM-FIELDS] Failed to update conversation state: ${await updateResponse.text()}`
                );
              } else {
                console.log(
                  `[DEBUG-FORM-FIELDS] Successfully updated conversation ${conversationId} to state 'completed', form field extraction should be triggered`
                );
              }

              break;
            }
          }
        } else {
          console.error(
            "[DEBUG-FORM-FIELDS] Missing Supabase credentials, cannot process function calls or update conversation state"
          );
        }
      } catch (error) {
        console.error(
          "[DEBUG-FORM-FIELDS] Error processing function calls:",
          error
        );
      }
      */
      console.log(`[DEBUG] Function calls were found but are now disabled: ${functionCalls.length}`);
    }

    // Create the final response to the user
    let finalResponseContent = responseContent;

    // If conversation was closed, use the farewell message
    if (conversationClosed && farewellMessage) {
      // Add the Submit & Close button to the farewell message
      finalResponseContent = farewellMessage + "\n\n<b>Submit & Close</b>";
    } else if (finalResponseContent) {
      // Check if the response suggests the conversation should end
      const farewellPhrases = [
        "thank you for chatting",
        "have a great day",
        "have a nice day",
        "have a good day",
        "farewell",
        "goodbye",
        "best of luck",
        "all the best",
        "take care",
        "best wishes",
        "I'll now close our conversation",
      ];

      // Check if the message contains any farewell phrases but wasn't already closed
      const lowerCaseContent = finalResponseContent.toLowerCase();
      const containsFarewell = farewellPhrases.some((phrase) =>
        lowerCaseContent.includes(phrase.toLowerCase())
      );

      // If this looks like a concluding message, add the Submit & Close button
      if (containsFarewell) {
        finalResponseContent += "\n\n<b>Submit & Close</b>";
      }
    }

    // Check if the response content indicates the conversation is ending,
    // but the model didn't explicitly call the close_conversation function
    const farewellPhrases = [
      "thank you for chatting",
      "have a great day",
      "have a nice day",
      "have a good day",
      "farewell",
      "goodbye",
      "best of luck",
      "all the best",
      "take care",
      "best wishes",
      "I'll now close our conversation",
    ];

    // Check if the message contains any farewell phrases but wasn't already closed
    if (!conversationClosed && finalResponseContent) {
      const lowerCaseContent = finalResponseContent.toLowerCase();
      const containsFarewell = farewellPhrases.some((phrase) =>
        lowerCaseContent.includes(phrase.toLowerCase())
      );

      // If the response contains a farewell phrase and looks like a conclusion
      if (containsFarewell) {
        console.log(
          "[DEBUG-FORM-FIELDS] Response contains farewell phrase, but auto-closing is now disabled."
        );

        /* Auto-closing is disabled
        try {
          if (conversationId) {
            const supabaseUrl = Deno.env.get("SUPABASE_URL");
            const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

            if (supabaseUrl && supabaseKey) {
              // Update conversation state to 'completed'
              console.log(
                `[DEBUG-FORM-FIELDS] Auto-closing: Updating conversation state to 'completed'`
              );
              const updateResponse = await fetch(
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

              if (updateResponse.ok) {
                console.log(
                  `[DEBUG-FORM-FIELDS] Successfully auto-closed conversation ${conversationId}. Form field extraction should be triggered.`
                );
                conversationClosed = true;
              } else {
                console.error(
                  `[DEBUG-FORM-FIELDS] Failed to auto-close conversation: ${await updateResponse.text()}`
                );
              }
            }
          }
        } catch (err) {
          console.error(
            "[DEBUG-FORM-FIELDS] Error during auto-closing conversation:",
            err
          );
        }
        */
      }
    }

    // Add usage data if available
    let usage = null;
    if (data.usage) {
      usage = {
        prompt_tokens: data.usage.prompt_tokens,
        completion_tokens: data.usage.completion_tokens,
        total_tokens: data.usage.total_tokens,
      };
    }

    // Add final response state debug log
    console.log(
      `[DEBUG-FORM-FIELDS] Sending response with conversation state: ${
        conversationClosed ? "completed" : "open"
      }`
    );

    return new Response(
      JSON.stringify({
        response: finalResponseContent,
        conversation_id: conversationId,
        responseId: responseId,
        usage: usage,
        conversationState: conversationClosed ? "completed" : "open",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in chat-with-agent function:", error);

    // Create detailed error response
    return new Response(
      JSON.stringify({
        error: error.message || "An unexpected error occurred",
        timestamp: new Date().toISOString(),
        details: error.stack || "No stack trace available",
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
