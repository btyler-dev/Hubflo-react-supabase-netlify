
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildSystemMessage } from "./context-builder.ts";
import { buildTools, checkIfConversationClosed } from "./tools.ts";
import { updateConversationState } from "./database.ts";
import { parseAssistantResponse } from "./response-parser.ts";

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
      agent_name: agent.name || agent.title || "unnamed",
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length,
      organization_id: agent.organization_id,
      rules_count: rules.length,
      knowledge_items_count: knowledgeItems.length,
      previousResponseId: previousResponseId || "not provided"
    });

    // Extract the latest user message
    const lastUserMessage = messages.filter(m => m.type === 'user').pop();
    if (!lastUserMessage) {
      throw new Error('No user message found in the conversation');
    }

    console.log("Latest user message:", lastUserMessage.content);

    // Build system message with all context
    console.log("Building system message with context");
    const systemMessage = await buildSystemMessage(agent, rules, knowledgeItems);
    console.log("System message length:", systemMessage.length);
    
    // Prepare the payload for the Responses API using Input Item List
    const openAIRequestBody = {
      model: 'gpt-4o',
      input: [
        // System message (using developer role for highest precedence)
        {
          type: "message",
          role: "developer",
          content: systemMessage
        }
      ],
      tools: buildTools(),
      metadata: {
        conversation_id: conversationId,
        agent_id: agent.id,
        is_public: isPublic ? "true" : "false"
      }
    };
    
    // If using previous response ID, only send the latest user message
    // Otherwise send the full conversation history
    if (previousResponseId && previousResponseId.startsWith('resp_')) {
      console.log("Using previous response ID:", previousResponseId);
      openAIRequestBody.previous_response_id = previousResponseId;
      
      // Just add the latest user message when using previous_response_id
      openAIRequestBody.input.push({
        type: "message",
        role: "user",
        content: lastUserMessage.content
      });
    } else {
      console.log("No valid previous response ID, sending full message history");
      // Add all previous messages when not using previous_response_id
      messages.forEach(msg => {
        openAIRequestBody.input.push({
          type: "message", 
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        });
      });
    }

    console.log(`Sending request to OpenAI Responses API for agent ${agent.id}`);
    
    // DETAILED REQUEST LOGGING - Add this to see the full request payload
    console.log("=================== FULL OPENAI REQUEST ===================");
    console.log(JSON.stringify(openAIRequestBody, null, 2));
    console.log("===========================================================");
    
    // Call OpenAI Responses API
    const startTime = Date.now();
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(openAIRequestBody),
    });
    const endTime = Date.now();

    console.log(`OpenAI API response received in ${endTime - startTime}ms with status: ${response.status}`);
    console.log("Response headers:", Object.fromEntries(response.headers));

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
      const responseText = await response.text();
      console.log("OpenAI API raw response (first 500 chars):", responseText.substring(0, 500) + "...");
      
      // DETAILED RESPONSE LOGGING - Add this to see the full response
      console.log("=================== FULL OPENAI RESPONSE ===================");
      console.log(responseText);
      console.log("=============================================================");
      
      data = JSON.parse(responseText);
      console.log("OpenAI API response parsed:", {
        id: data.id,
        model: data.model,
        has_output: !!data.output,
        output_type: data.output ? typeof data.output : 'undefined',
        output_length: data.output ? data.output.length : 0
      });
      
      // Log the structure of the output for better debugging
      if (data.output && Array.isArray(data.output)) {
        console.log("Output structure (items):");
        data.output.forEach((item, index) => {
          console.log(`[${index}] Type: ${item.type}, Content type: ${typeof item.content}, Role: ${item.role || 'n/a'}`);
          
          // For deeper debugging of complex content structures
          if (item.content && Array.isArray(item.content)) {
            console.log(`    Content items (${item.content.length}):`);
            item.content.forEach((contentItem, cIdx) => {
              console.log(`    [${cIdx}] Type: ${contentItem.type}, Value: ${typeof contentItem.text || contentItem.value || 'unknown'}`);
            });
          }
        });
      } else if (data.output && typeof data.output === 'object') {
        console.log("Output is an object with keys:", Object.keys(data.output));
      }
    } catch (e) {
      console.error("Failed to parse OpenAI response:", e);
      throw new Error('Failed to parse OpenAI response: ' + e.message);
    }
    
    // Parse the response
    console.log("Parsing assistant response from OpenAI data");
    const { assistantContent, conversationClosed } = parseAssistantResponse(data);
    
    // Make sure we actually got some content
    if (!assistantContent) {
      console.error("No assistant content extracted from response");
      throw new Error("Failed to extract content from the assistant's response");
    }
    
    console.log("Assistant content length:", assistantContent.length);
    console.log("Content preview:", assistantContent.substring(0, 100) + "...");
    
    // Update conversation state if needed
    if (conversationClosed && conversationId) {
      console.log("Conversation marked as closed, updating in database");
      await updateConversationState(conversationId, 'completed');
    }

    // Add usage data if available
    let usage = null;
    if (data.usage) {
      usage = {
        prompt_tokens: data.usage.prompt_tokens,
        completion_tokens: data.usage.completion_tokens,
        total_tokens: data.usage.total_tokens
      };
      console.log("OpenAI API usage recorded:", usage);
    }

    // Format the final response for the client
    const clientResponse = {
      response: assistantContent,
      conversation_id: conversationId,
      responseId: data.id,
      usage: usage,
      conversationState: conversationClosed ? 'completed' : 'open'
    };
    
    console.log("Returning response to client:", {
      content_length: clientResponse.response.length,
      response_id: clientResponse.responseId,
      conversation_state: clientResponse.conversationState
    });

    // Return formatted response
    return new Response(
      JSON.stringify(clientResponse),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
