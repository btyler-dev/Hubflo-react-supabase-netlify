
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      console.error("Missing OpenAI API key in environment variables");
      throw new Error('OpenAI API key is not configured');
    }

    // Parse request body
    let requestBody;
    try {
      requestBody = await req.json();
    } catch (e) {
      console.error("Failed to parse request body:", e);
      throw new Error('Invalid request format: ' + e.message);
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
      agentChatUser = null
    } = requestBody;

    // Validate required parameters
    if (!agent || !agent.id || !messages || !messages.length) {
      console.error("Missing required parameters:", { 
        agent_id: agent?.id, 
        messages_provided: !!messages && messages.length > 0 
      });
      throw new Error('Missing required parameters: agent or messages');
    }

    // Log request details to help with debugging
    console.log("Processing chat request:", {
      agent_id: agent.id,
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length,
      organization: agent.organization_id ? "provided" : "not provided",
      rules_count: rules.length,
      knowledge_items_count: knowledgeItems.length
    });

    // Extract the latest user message
    const lastUserMessage = messages.filter(m => m.type === 'user').pop();
    if (!lastUserMessage) {
      throw new Error('No user message found in the conversation');
    }

    // Build system message using all available context
    let systemMessage = "You are a helpful assistant.";
    
    // Add agent instructions if available
    if (agent.instructions) {
      systemMessage = agent.instructions;
    }
    
    // Add agent organization general instructions if available
    const orgInstructions = agent.organizations?.general_instructions || 
                           agent.organization?.general_instructions;
    if (orgInstructions) {
      systemMessage += "\n\n" + orgInstructions;
    }
    
    // Add agent organization general restrictions if available
    const orgRestrictions = agent.organizations?.general_restrictions || 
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
    const toneOfVoice = agent.tone_of_voice || 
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
          "Professional": "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes.",
          "Friendly": "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague.",
          "Casual": "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful.",
          "Technical": "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information.",
          "Empathetic": "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions."
        };
        toneDescription = toneDescriptions[toneOfVoice as keyof typeof toneDescriptions] || `Use a ${toneOfVoice} tone of voice`;
      }
      
      systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
    }
    
    // Add response length instruction
    const responseLength = agent.response_length || 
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
          "Balanced": "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity.",
          "Concise": "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers.",
          "Detailed": "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful.",
          "Minimal": "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information.",
          "Comprehensive": "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity."
        };
        lengthDescription = lengthDescriptions[responseLength as keyof typeof lengthDescriptions] || `Use ${responseLength} response length`;
      }
      
      systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
    }
    
    // Add knowledge context if available
    if (knowledgeItems && knowledgeItems.length > 0) {
      systemMessage += "\n\nHere is some additional knowledge you should use to answer questions:\n";
      knowledgeItems.forEach((item, index) => {
        systemMessage += `\n--- Knowledge Item ${index + 1}: ${item.title || 'Untitled'} ---\n`;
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (supabaseUrl && supabaseKey) {
      try {
        const formFieldsResponse = await fetch(
          `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agent.id}&order=position.asc`,
          {
            headers: {
              'Authorization': `Bearer ${supabaseKey}`,
              'apikey': supabaseKey
            }
          }
        );

        if (formFieldsResponse.ok) {
          const formFields = await formFieldsResponse.json();
          
          if (formFields && formFields.length > 0) {
            const requiredFields = formFields.filter(f => f.is_required);
            
            systemMessage += "\n\n--- FORM FIELDS TO COLLECT ---\n";
            systemMessage += "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";
            
            formFields.forEach((field, index) => {
              systemMessage += `${index + 1}. ${field.title}${field.is_required ? ' (REQUIRED)' : ' (Optional)'}: ${field.field_key}\n`;
              if (field.description) {
                systemMessage += `   Description: ${field.description}\n`;
              }
            });
            
            if (requiredFields.length > 0) {
              systemMessage += "\nIMPORTANT: You MUST collect all the REQUIRED fields before ending the conversation. Continue the conversation until you have gathered all required information, but do so in a natural conversational way. If the user tries to end the conversation before providing all required fields, politely ask for the missing information.\n";
            }
          }
        }
      } catch (err) {
        console.error("Error fetching form fields:", err);
      }
    }

    // Add instructions for providing follow-up suggestions
    systemMessage += "\n\nAfter providing your main answer, suggest up to 3 follow-up questions or topics that the user might want to explore next. Wrap each follow-up suggestion in <f> tags. For example: '<f>What are your hours?</f>', '<f>Do you offer delivery?</f>'. Keep your follow-up suggestions concise and relevant to the preceding conversation.";

    // Add instructions for conversation closing and the Submit & Close button
    systemMessage += "\n\n--- CONVERSATION MANAGEMENT ---\n";
    systemMessage += "You have the ability and responsibility to close conversations when they've reached a natural conclusion. To close a conversation, use the close_conversation function with an appropriate farewell message. Close the conversation when:";
    systemMessage += "\n1. The user's inquiry has been fully addressed";
    systemMessage += "\n2. The conversation has reached a natural conclusion";
    systemMessage += "\n3. The user has indicated they have no further questions";
    systemMessage += "\n4. You've provided a final response with a clear conclusion";
    systemMessage += "\n5. You have collected ALL required form fields (if any)";
    systemMessage += "\nAfter providing a farewell message that indicates the conversation is ending, ALWAYS use the close_conversation function.";
    systemMessage += "\n\nWhen you are ready to close the conversation in the next interaction or believe the conversation is nearing its conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation. Do not explain what the button does, simply include the text marker at the end of your message when the conversation is ready to conclude.";
    
    // Format messages for OpenAI
    const formattedMessages = [
      { role: 'system', content: systemMessage },
    ];

    // Add previous messages for context
    messages.forEach(message => {
      formattedMessages.push({
        role: message.type === 'user' ? 'user' : 'assistant',
        content: message.content
      });
    });

    console.log(`Sending request to OpenAI API with ${formattedMessages.length} messages`);
    
    // Call OpenAI API
    const openAIRequestBody: any = {
      model: 'gpt-4o-mini',
      messages: formattedMessages,
      temperature: 0.7,
      max_tokens: 1000,
    };

    // Define the close conversation tool
    const closeConversationTool = {
      type: "function",
      function: {
        name: "close_conversation",
        description: "Close the current conversation with a farewell message when the conversation has reached its natural conclusion",
        parameters: {
          type: "object",
          properties: {
            farewell_message: {
              type: "string",
              description: "A friendly farewell message to end the conversation"
            }
          },
          required: ["farewell_message"]
        }
      }
    };

    // Define tools array with the function and web search
    // FIXED: The web search tool needs to be formatted as per OpenAI's requirements
    openAIRequestBody.tools = [
      closeConversationTool,
      {
        type: "web_search"
      }
    ];
    
    // Set tool_choice to auto to let OpenAI decide when to use tools
    openAIRequestBody.tool_choice = "auto";
    
    console.log("OpenAI request body:", JSON.stringify(openAIRequestBody, null, 2));
    
    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(openAIRequestBody),
    });

    // Check for HTTP errors in OpenAI response
    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API HTTP error:", response.status, response.statusText);
      console.error("OpenAI API error response:", errorText);
      
      let errorData;
      try {
        errorData = JSON.parse(errorText);
        console.error("Parsed OpenAI error:", errorData);
      } catch (e) {
        console.error("Could not parse OpenAI error as JSON");
      }

      throw new Error(`OpenAI API error (${response.status}): ${errorData?.error?.message || response.statusText || 'Unknown error'}`);
    }

    // Parse OpenAI response data
    let data;
    try {
      data = await response.json();
      console.log("OpenAI API response received successfully");
    } catch (e) {
      console.error("Failed to parse OpenAI response:", e);
      throw new Error('Failed to parse OpenAI response: ' + e.message);
    }

    // Extract assistant response and tool calls
    const assistantMessage = data.choices[0].message;
    const responseId = data.id || null;
    const toolCalls = assistantMessage.tool_calls || [];
    
    // Get the content from the message - may be null if only tool calls were returned
    const responseContent = assistantMessage.content || "";

    // Track if conversation was closed
    let conversationClosed = false;
    let farewellMessage = "";

    // Process close_conversation function call if present
    if (toolCalls.length > 0 && conversationId) {
      try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        
        if (supabaseUrl && supabaseKey) {
          console.log(`Processing ${toolCalls.length} tool calls`);
          
          for (const toolCall of toolCalls) {
            if (toolCall.type === 'function' && toolCall.function) {
              const funcName = toolCall.function.name;
              
              // Check if this is a close conversation function
              if (funcName === 'close_conversation') {
                try {
                  const argumentsJson = JSON.parse(toolCall.function.arguments);
                  farewellMessage = argumentsJson.farewell_message || "Thank you for chatting with me. Have a great day!";
                  conversationClosed = true;
                  
                  console.log(`Closing conversation ${conversationId} with message: ${farewellMessage}`);
                  
                  // Update conversation state to 'completed'
                  const updateResponse = await fetch(
                    `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
                    {
                      method: 'PATCH',
                      headers: {
                        'apikey': supabaseKey,
                        'Authorization': `Bearer ${supabaseKey}`,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=minimal'
                      },
                      body: JSON.stringify({
                        state: 'completed',
                        updated_at: new Date().toISOString()
                      })
                    }
                  );
                  
                  if (!updateResponse.ok) {
                    console.error(`Failed to update conversation state: ${await updateResponse.text()}`);
                  } else {
                    console.log(`Successfully updated conversation ${conversationId} to state 'completed'`);
                  }
                } catch (err) {
                  console.error(`Error processing close conversation function:`, err);
                }
              }
            }
          }
        } else {
          console.error("Missing Supabase credentials, cannot process function calls");
        }
      } catch (error) {
        console.error("Error processing function calls:", error);
      }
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
        "I'll now close our conversation"
      ];
      
      // Check if the message contains any farewell phrases but wasn't already closed
      const lowerCaseContent = finalResponseContent.toLowerCase();
      const containsFarewell = farewellPhrases.some(phrase => lowerCaseContent.includes(phrase.toLowerCase()));
      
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
      "I'll now close our conversation"
    ];
    
    // Check if the message contains any farewell phrases but wasn't already closed
    if (!conversationClosed && finalResponseContent) {
      const lowerCaseContent = finalResponseContent.toLowerCase();
      const containsFarewell = farewellPhrases.some(phrase => lowerCaseContent.includes(phrase.toLowerCase()));
      
      // If the response contains a farewell phrase and looks like a conclusion
      if (containsFarewell) {
        console.log("Response contains farewell phrase but conversation wasn't explicitly closed. Auto-closing now.");
        
        // Automatically close the conversation
        try {
          if (conversationId) {
            const supabaseUrl = Deno.env.get('SUPABASE_URL');
            const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
            
            if (supabaseUrl && supabaseKey) {
              // Update conversation state to 'completed'
              const updateResponse = await fetch(
                `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
                {
                  method: 'PATCH',
                  headers: {
                    'apikey': supabaseKey,
                    'Authorization': `Bearer ${supabaseKey}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                  },
                  body: JSON.stringify({
                    state: 'completed',
                    updated_at: new Date().toISOString()
                  })
                }
              );
              
              if (updateResponse.ok) {
                console.log(`Successfully auto-closed conversation ${conversationId} based on farewell content`);
                conversationClosed = true;
              } else {
                console.error(`Failed to auto-close conversation: ${await updateResponse.text()}`);
              }
            }
          }
        } catch (err) {
          console.error("Error during auto-closing conversation:", err);
        }
      }
    }

    // Add usage data if available
    let usage = null;
    if (data.usage) {
      usage = {
        prompt_tokens: data.usage.prompt_tokens,
        completion_tokens: data.usage.completion_tokens,
        total_tokens: data.usage.total_tokens
      };
    }

    return new Response(
      JSON.stringify({ 
        response: finalResponseContent,
        conversation_id: conversationId,
        responseId: responseId,
        usage: usage,
        conversationState: conversationClosed ? 'completed' : 'open'
      }),
      { 
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        } 
      }
    );
  } catch (error) {
    console.error("Error in chat-with-agent function:", error);
    
    // Create detailed error response
    return new Response(
      JSON.stringify({ 
        error: error.message || 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
        details: error.stack || 'No stack trace available'
      }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json' 
        } 
      }
    );
  }
});
