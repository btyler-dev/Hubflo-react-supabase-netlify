// -------------------------------------------
// COMBINED EDGE FUNCTION FOR EASY DEPLOYMENT
// -------------------------------------------
// This file combines all modules from the modular implementation
// to make deployment easier through the Supabase dashboard.
// Uses only the OpenAI Responses API (deprecated Chat Completions API is no longer used)
// DEBUGGING VERSION - Web search removed
// Just copy and paste this entire file into the Supabase Edge Function editor.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// -------------------------------------------
// START OF CONTEXT BUILDER MODULE
// -------------------------------------------

// Builds complete system message from all agent context
async function buildSystemMessage(agent, rules, knowledgeItems) {
  try {
    console.log("Building system message...");
    let systemMessage = agent.instructions || "You are a helpful assistant.";
    
    // Add organization context
    systemMessage = addOrganizationContext(systemMessage, agent);
    
    // Add agent-specific context
    systemMessage = addAgentContext(systemMessage, agent);
    
    // Add knowledge items
    systemMessage = addKnowledgeItems(systemMessage, knowledgeItems);
    
    // Add rules
    systemMessage = addRules(systemMessage, rules);
    
    // Add form fields (fetched from database)
    const formFieldsInstructions = await getFormFieldsInstructions(agent.id);
    systemMessage += formFieldsInstructions;
    
    // Add UI-specific instructions
    systemMessage = addUIInstructions(systemMessage);
    
    // Add conversation management instructions
    systemMessage = addConversationManagementInstructions(systemMessage);
    
    console.log("System message built successfully");
    return systemMessage;
  } catch (error) {
    console.error("Error building system message:", error);
    throw new Error(`Failed to build system message: ${error.message}`);
  }
}

function addOrganizationContext(systemMessage, agent) {
  try {
    // Add org instructions
    const orgInstructions = agent.organizations?.general_instructions || 
                           agent.organization?.general_instructions;
    if (orgInstructions) {
      systemMessage += "\n\n" + orgInstructions;
    }
    
    // Add org restrictions
    const orgRestrictions = agent.organizations?.general_restrictions || 
                          agent.organization?.general_restrictions;
    if (orgRestrictions) {
      systemMessage += "\n\n" + orgRestrictions;
    }
    
    return systemMessage;
  } catch (error) {
    console.error("Error adding organization context:", error);
    return systemMessage; // Return the original message on error
  }
}

function addAgentContext(systemMessage, agent) {
  try {
    // Add agent-specific instructions
    if (agent.general_instructions) {
      systemMessage += "\n\n" + agent.general_instructions;
    }
    
    // Add agent-specific restrictions
    if (agent.general_restrictions) {
      systemMessage += "\n\n" + agent.general_restrictions;
    }
    
    // Add tone of voice
    const toneOfVoice = agent.tone_of_voice || 
                       agent.organizations?.tone_of_voice || 
                       agent.organization?.tone_of_voice;
    if (toneOfVoice) {
      const toneDescription = getToneDescription(agent, toneOfVoice);
      systemMessage += `\n\n--- TONE OF VOICE ---\n${toneDescription}`;
    }
    
    // Add response length
    const responseLength = agent.response_length || 
                         agent.organizations?.response_length || 
                         agent.organization?.response_length;
    if (responseLength) {
      const lengthDescription = getLengthDescription(agent, responseLength);
      systemMessage += `\n\n--- RESPONSE LENGTH ---\n${lengthDescription}`;
    }
    
    return systemMessage;
  } catch (error) {
    console.error("Error adding agent context:", error);
    return systemMessage; // Return the original message on error
  }
}

function addKnowledgeItems(systemMessage, knowledgeItems) {
  try {
    if (knowledgeItems && knowledgeItems.length > 0) {
      systemMessage += "\n\nHere is some additional knowledge you should use to answer questions:\n";
      knowledgeItems.forEach((item, index) => {
        systemMessage += `\n--- Knowledge Item ${index + 1}: ${item.title || 'Untitled'} ---\n${item.content}\n`;
      });
    }
    
    return systemMessage;
  } catch (error) {
    console.error("Error adding knowledge items:", error);
    return systemMessage; // Return the original message on error
  }
}

function addRules(systemMessage, rules) {
  try {
    if (rules && rules.length > 0) {
      systemMessage += "\n\nHere are some rules you must follow:\n";
      rules.forEach((rule, index) => {
        systemMessage += `\n--- Rule ${index + 1} ---\nWhen: ${rule.when_condition}\nThen: ${rule.then_action}\n`;
      });
    }
    
    return systemMessage;
  } catch (error) {
    console.error("Error adding rules:", error);
    return systemMessage; // Return the original message on error
  }
}

function addUIInstructions(systemMessage) {
  try {
    systemMessage += "\n\nIf relevant, you'll end your answer by suggesting a few quick follow up inputs to the user and format it with <f> tags. For example if asking a question like \"Do you live in NYC\" you can suggest <f>Yes</f> <f>No</f>. Keep in mind that the suggest answers or follow up should be kept short and look like it's a message written by the user not you as an answer or follow up. And only use if it makes sense";
    
    systemMessage += "\n\nWhen you are ready to close the conversation in the next interaction or believe the conversation is nearing its conclusion, add the text '<b>Submit & Close</b>' at the end of your message. This will display a button for the user to close the conversation.";
    
    return systemMessage;
  } catch (error) {
    console.error("Error adding UI instructions:", error);
    return systemMessage; // Return the original message on error
  }
}

function addConversationManagementInstructions(systemMessage) {
  try {
    systemMessage += "\n\n--- CONVERSATION MANAGEMENT ---\n";
    systemMessage += "You have the ability and responsibility to close conversations when they've reached a natural conclusion. To close a conversation, use the close_conversation function with an appropriate farewell message. Close the conversation when:";
    systemMessage += "\n1. The user's inquiry has been fully addressed";
    systemMessage += "\n2. The conversation has reached a natural conclusion";
    systemMessage += "\n3. The user has indicated they have no further questions";
    systemMessage += "\n4. You've provided a final response with a clear conclusion";
    systemMessage += "\n5. You have collected ALL required form fields (if any)";
    systemMessage += "\nAfter providing a farewell message that indicates the conversation is ending, ALWAYS use the close_conversation function.";
    
    return systemMessage;
  } catch (error) {
    console.error("Error adding conversation management instructions:", error);
    return systemMessage; // Return the original message on error
  }
}

async function getFormFieldsInstructions(agentId) {
  try {
    console.log(`Fetching form fields for agent ${agentId}...`);
    // Fetch form fields from database
    const formFields = await fetchFormFields(agentId);
    
    if (!formFields || formFields.length === 0) {
      console.log("No form fields found for this agent");
      return "";
    }
    
    const requiredFields = formFields.filter(f => f.is_required);
    
    let instructions = "\n\n--- FORM FIELDS TO COLLECT ---\n";
    instructions += "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";
    
    formFields.forEach((field, index) => {
      instructions += `${index + 1}. ${field.title}${field.is_required ? ' (REQUIRED)' : ' (Optional)'}: ${field.field_key}\n`;
      if (field.description) {
        instructions += `   Description: ${field.description}\n`;
      }
    });
    
    if (requiredFields.length > 0) {
      instructions += "\nIMPORTANT: You MUST collect all the REQUIRED fields before ending the conversation. Continue the conversation until you have gathered all required information, but do so in a natural conversational way. If the user tries to end the conversation before providing all required fields, politely ask for the missing information.\n";
    }
    
    console.log(`Form fields instructions created with ${formFields.length} fields (${requiredFields.length} required)`);
    return instructions;
  } catch (error) {
    console.error("Error getting form fields instructions:", error);
    return ""; // Return empty string on error
  }
}

// Helper functions for tone and length descriptions
function getToneDescription(agent, toneOfVoice) {
  try {
    // Get tone description from agent or use default
    let toneDescription;
    
    if (agent.tone_of_voice_description) {
      toneDescription = agent.tone_of_voice_description;
    } else if (agent.organizations?.tone_of_voice_description) {
      toneDescription = agent.organizations.tone_of_voice_description;
    } else if (agent.organization?.tone_of_voice_description) {
      toneDescription = agent.organization.tone_of_voice_description;
    } else {
      // Fallback descriptions
      const toneDescriptions = {
        "Professional": "Use formal language, avoid casual expressions, maintain a business-appropriate tone at all times. Be respectful, precise, and thorough while avoiding humor or personal anecdotes.",
        "Friendly": "Adopt a warm, approachable tone that balances professionalism with conversational friendliness. Use occasional light humor where appropriate and show empathy in responses. Aim to sound like a helpful colleague.",
        "Casual": "Use relaxed, everyday language that feels conversational and informal. Feel free to use common expressions, contractions, and a more personal tone. Be friendly and relatable while remaining respectful.",
        "Technical": "Employ precise terminology and detailed explanations. Prioritize accuracy and thoroughness over simplicity. Use industry-standard terms and concepts, and provide context for technical information.",
        "Empathetic": "Focus on understanding and acknowledging user feelings. Use supportive language, validate concerns, and demonstrate active listening. Show compassion and patience in all interactions."
      };
      toneDescription = toneDescriptions[toneOfVoice] || `Use a ${toneOfVoice} tone of voice`;
    }
    
    return toneDescription;
  } catch (error) {
    console.error("Error getting tone description:", error);
    return `Use a ${toneOfVoice || 'professional'} tone of voice`; // Return basic description on error
  }
}

function getLengthDescription(agent, responseLength) {
  try {
    // Get length description from agent or use default
    let lengthDescription;
    
    if (agent.response_length_description) {
      lengthDescription = agent.response_length_description;
    } else if (agent.organizations?.response_length_description) {
      lengthDescription = agent.organizations.response_length_description;
    } else if (agent.organization?.response_length_description) {
      lengthDescription = agent.organization.response_length_description;
    } else {
      // Fallback descriptions
      const lengthDescriptions = {
        "Balanced": "Provide comprehensive answers that cover all necessary details while remaining concise. Aim for 2-3 paragraphs for complex questions, with bulleted lists where appropriate. Strike a balance between thoroughness and brevity.",
        "Concise": "Keep responses brief and to the point. Use short paragraphs, focus only on the most essential information, and minimize examples unless specifically requested. Ideal for busy users who need quick answers.",
        "Detailed": "Provide thorough, comprehensive responses that explore all aspects of a question. Include examples, context, and additional relevant information. Use multiple paragraphs, lists, and structured information where helpful.",
        "Minimal": "Provide the shortest possible answers that still address the question. Use single sentences or very short paragraphs. Focus exclusively on answering exactly what was asked with no additional information.",
        "Comprehensive": "Deliver exhaustive responses that cover every angle of a topic. Include detailed explanations, multiple examples, potential alternatives, and related considerations. Prioritize completeness over brevity."
      };
      lengthDescription = lengthDescriptions[responseLength] || `Use ${responseLength} response length`;
    }
    
    return lengthDescription;
  } catch (error) {
    console.error("Error getting length description:", error);
    return `Use balanced response length`; // Return basic description on error
  }
}

// -------------------------------------------
// START OF DATABASE MODULE
// -------------------------------------------

// Database interactions
async function updateConversationState(conversationId, state) {
  try {
    console.log(`Updating conversation state for ${conversationId} to '${state}'...`);
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials");
      throw new Error("Missing Supabase credentials (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)");
    }
    
    const response = await fetch(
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
          state: state,
          updated_at: new Date().toISOString()
        })
      }
    );
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Failed to update conversation state: ${errorText}`);
      throw new Error(`Failed to update conversation state: ${response.status} - ${errorText}`);
    } else {
      console.log(`Successfully updated conversation ${conversationId} to state '${state}'`);
    }
  } catch (err) {
    console.error("Error updating conversation state:", err);
    throw err; // Re-throw to handle at a higher level
  }
}

// Fetch form fields for an agent
async function fetchFormFields(agentId) {
  try {
    console.log(`Fetching form fields for agent ${agentId}...`);
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials");
      throw new Error("Missing Supabase credentials (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)");
    }
    
    const response = await fetch(
      `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agentId}&order=position.asc`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        }
      }
    );
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Failed to fetch form fields: ${errorText}`);
      throw new Error(`Failed to fetch form fields: ${response.status} - ${errorText}`);
    }
    
    const fields = await response.json();
    console.log(`Retrieved ${fields.length} form fields for agent ${agentId}`);
    return fields;
  } catch (err) {
    console.error("Error fetching form fields:", err);
    return []; // Return empty array on error to allow the function to continue
  }
}

// -------------------------------------------
// START OF TOOLS MODULE
// -------------------------------------------

// Define tools for the OpenAI API
function buildTools() {
  try {
    console.log("Building OpenAI tools...");
    const tools: any[] = [];
    
    // Web search tool example - uncomment when ready to use
    // tools.push({
    //   type: "web_search_preview"
    // });
    
    // Function tool example - name is at the top level for function type
    tools.push({
      type: "function",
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
    });
    
    console.log(`Built ${tools.length} tools, first tool type: ${tools[0]?.type}, name: ${tools[0]?.name || 'none'}`);
    return tools;
  } catch (error) {
    console.error("Error building tools:", error);
    // Return a minimal set of tools on error
    return [{
      type: "function",
      name: "close_conversation",
      description: "Close the conversation",
      parameters: {
        type: "object",
        properties: {
          farewell_message: { type: "string" }
        },
        required: ["farewell_message"]
      }
    }];
  }
}

// Check if conversation was closed via function call or farewell message
function checkIfConversationClosed(data) {
  try {
    // Check for function calls in the response
    const assistantMessage = data.output?.find(item => 
      item.type === 'message' && item.role === 'assistant'
    );
    
    if (!assistantMessage) {
      return false;
    }
    
    // Check for function calls first - handle the proper structure from Responses API
    // Function calls now have type 'function_call' in the content array
    const functionCalls = assistantMessage.content?.filter(content => 
      content.type === 'function_call' && content.name === 'close_conversation'
    ) || [];
    
    if (functionCalls.length > 0) {
      console.log("Conversation closed via function call");
      return true;
    }
    
    // Then check for farewell phrases
    const textContent = assistantMessage.content?.find(content => 
      content.type === 'output_text'
    )?.text || '';
    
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
    
    const isClosed = farewellPhrases.some(phrase => 
      textContent.toLowerCase().includes(phrase.toLowerCase())
    );
    
    if (isClosed) {
      console.log("Conversation closed via farewell message");
    }
    
    return isClosed;
  } catch (error) {
    console.error("Error checking if conversation closed:", error);
    return false; // Default to not closed on error
  }
}

// -------------------------------------------
// START OF RESPONSE PARSER MODULE
// -------------------------------------------

// Parse OpenAI response from the Responses API
function parseAssistantResponse(data) {
  try {
    console.log("Parsing assistant response...");
    // Detailed debug for the response structure
    console.log(`Response data structure: ${JSON.stringify({
      id: data.id,
      model: data.model,
      output_types: data.output?.map(item => item.type) || []
    })}`);
    
    // Find assistant message in the output array
    const assistantMessage = data.output?.find(item => 
      item.type === 'message' && item.role === 'assistant'
    );
    
    if (!assistantMessage) {
      console.error("No assistant message found in OpenAI response");
      return { assistantContent: "", conversationClosed: false };
    }
    
    // Extract text content from the message content array
    const textContent = assistantMessage.content?.find(content => 
      content.type === 'output_text'
    );
    
    let assistantContent = textContent?.text || '';
    
    // Web search results parsing removed since we're not using web search
    
    // Check if conversation was closed by function call - with proper structure
    const functionCalls = assistantMessage.content?.filter(content => 
      content.type === 'function_call' && content.name === 'close_conversation'
    ) || [];
    
    // Log function call details if any
    if (functionCalls.length > 0) {
      console.log(`Found ${functionCalls.length} function calls:`, 
        JSON.stringify(functionCalls.map(f => ({ name: f.name, args: f.arguments })))
      );
    }
    
    // If we have a function call to close, it's definitely closed
    if (functionCalls.length > 0) {
      console.log("Conversation closed via function call detected in response parser");
      return { assistantContent, conversationClosed: true };
    }
    
    // Otherwise check for farewell phrases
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
    
    const conversationClosed = farewellPhrases.some(phrase => 
      assistantContent.toLowerCase().includes(phrase.toLowerCase())
    );
    
    if (conversationClosed) {
      console.log("Conversation closed via farewell message detected in response parser");
    }
    
    console.log(`Successfully parsed response with ${assistantContent.length} characters`);
    return { assistantContent, conversationClosed };
  } catch (error) {
    console.error("Error parsing assistant response:", error);
    return { 
      assistantContent: "I apologize, but I encountered an error processing your request. Please try again.", 
      conversationClosed: false 
    };
  }
}

// -------------------------------------------
// START OF MAIN HANDLER
// -------------------------------------------

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log("Handling OPTIONS request");
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log(`Starting chat-with-agent-v2 function - NO WEB SEARCH VERSION`);
    
    // Check environment variables
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    console.log("Environment variables check:", {
      openAIApiKey: openAIApiKey ? "Present" : "Missing",
      supabaseUrl: supabaseUrl ? "Present" : "Missing",
      supabaseKey: supabaseKey ? "Present" : "Missing"
    });
    
    if (!openAIApiKey) {
      console.error("Missing OpenAI API key in environment variables");
      throw new Error('OpenAI API key is not configured');
    }
    
    if (!supabaseUrl || !supabaseKey) {
      console.error("Missing Supabase credentials in environment variables");
      throw new Error('Supabase credentials are not configured');
    }

    // Parse request body
    let requestBody;
    try {
      requestBody = await req.json();
      console.log("Request body parsed successfully");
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

    // Build system message with all context
    const systemMessage = await buildSystemMessage(agent, rules, knowledgeItems);
    console.log(`System message built with length ${systemMessage.length}`);
    
    // Prepare the payload for the Responses API using Input Item List
    const openAIRequestBody: any = {
      model: 'gpt-4o',
      input: [
        // System message (using developer role for highest precedence)
        {
          type: "message",
          role: "developer",
          content: systemMessage
        },
        // Add all previous messages
        ...messages.map(msg => ({
          type: "message",
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        }))
      ],
      tools: buildTools(),
      metadata: {
        conversation_id: conversationId,
        agent_id: agent.id,
        is_public: isPublic ? "true" : "false"
      }
    };

    // If there's a previous response ID, add it
    if (previousResponseId?.startsWith('resp_')) {
      openAIRequestBody.previous_response_id = previousResponseId;
      console.log(`Using previous response ID: ${previousResponseId}`);
    }

    console.log(`Sending request to OpenAI Responses API for agent ${agent.id}`);
    console.log(`Request payload summary: ${JSON.stringify({
      model: openAIRequestBody.model,
      input_message_count: openAIRequestBody.input.length,
      tool_count: openAIRequestBody.tools.length,
      has_previous_response: !!openAIRequestBody.previous_response_id
    })}`);
    
    // Detailed logging of tools structure to debug the missing name parameter issue
    console.log(`Tools structure for debugging: ${JSON.stringify(openAIRequestBody.tools)}`);
    
    // Call OpenAI Responses API
    const response = await fetch('https://api.openai.com/v1/responses', {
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
      console.log(`Response summary: ${JSON.stringify({
        id: data.id,
        model: data.model,
        output_items: data.output?.length || 0
      })}`);
    } catch (e) {
      console.error("Failed to parse OpenAI response:", e);
      throw new Error('Failed to parse OpenAI response: ' + e.message);
    }
    
    // Parse the response
    const { assistantContent, conversationClosed } = parseAssistantResponse(data);
    
    // Update conversation state if needed
    if (conversationClosed && conversationId) {
      await updateConversationState(conversationId, 'completed');
    }

    // Add usage data if available
    let usage: any = null;
    if (data.usage) {
      usage = {
        prompt_tokens: data.usage.prompt_tokens,
        completion_tokens: data.usage.completion_tokens,
        total_tokens: data.usage.total_tokens
      };
      console.log(`Usage data: ${JSON.stringify(usage)}`);
    }

    // Return formatted response
    console.log("Sending successful response back to client");
    return new Response(
      JSON.stringify({ 
        response: assistantContent,
        conversation_id: conversationId,
        responseId: data.id,
        usage: usage,
        conversationState: conversationClosed ? 'completed' : 'open'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("Error in chat-with-agent function:", error);
    
    // Create detailed error response
    return new Response(
      JSON.stringify({ 
        error: error.message || 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
        details: error.stack || 'No stack trace available',
        env_check: {
          openai_key: !!Deno.env.get('OPENAI_API_KEY') ? "present" : "missing",
          supabase_url: !!Deno.env.get('SUPABASE_URL') ? "present" : "missing",
          supabase_key: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ? "present" : "missing",
        }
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