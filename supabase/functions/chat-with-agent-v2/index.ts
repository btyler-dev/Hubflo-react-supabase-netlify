import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.23.0"; // Needed for JWT verification
import { buildSystemMessage } from "./context-builder.ts";
import { buildTools } from "./tools.ts";
import { updateConversationState } from "./database.ts";
import { parseAssistantResponse } from "./response-parser.ts";

/**
 * @deprecated This function is deprecated. Please use 'chat-with-agent' instead.
 * This is kept for backward compatibility only.
 */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
};

/**
 * Formats user information as a clean string with only non-empty fields
 * @param user The agent chat user object with potential custom fields
 * @returns Formatted string "User information: name=xxxx email=xxxx custom_field=xxx"
 */
function formatUserInformation(user: any): string {
  if (!user) return "";
  
  // Start with the base string
  let result = "User information:";
  let hasAnyField = false;
  
  // Add standard fields if they exist
  if (user.name && user.name.trim()) {
    result += ` name=${user.name.trim()}`;
    hasAnyField = true;
  }
  
  if (user.email && user.email.trim()) {
    result += ` email=${user.email.trim()}`;
    hasAnyField = true;
  }
  
  if (user.phone && user.phone.trim()) {
    result += ` phone=${user.phone.trim()}`;
    hasAnyField = true;
  }
  
  // Handle any additional custom fields from pre_session_fields
  if (user.pre_session_fields && typeof user.pre_session_fields === 'object') {
    Object.entries(user.pre_session_fields).forEach(([key, value]) => {
      if (value && String(value).trim()) {
        result += ` ${key}=${String(value).trim()}`;
        hasAnyField = true;
      }
    });
  }
  
  // Return empty string if no fields were added
  return hasAnyField ? result : "";
}

serve(async (req)=>{
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: corsHeaders
    });
  }
  try {
    // --- JWT Verification --- 
    const requestBody = await req.json(); // Parse body ONCE here
    const { isPublic = false } = requestBody;
    let user = null; // Use 'any' for now, or import Supabase User type if available in Deno context
    if (!isPublic) {
      console.log("Internal request detected (isPublic=false), verifying JWT...");
      try {
        // Create a Supabase client with the Auth context of the request
        const supabaseClient = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
          global: {
            headers: {
              Authorization: req.headers.get("Authorization")
            }
          }
        });
        // Get the user object
        const { data: { user: jwtUser }, error: jwtError } = await supabaseClient.auth.getUser();
        if (jwtError) throw jwtError;
        if (!jwtUser) throw new Error("User not found for provided JWT");
        user = jwtUser; // Store the authenticated user
        console.log("JWT verified successfully for user:", user.id);
      } catch (error) {
        console.error("JWT verification failed:", error);
        return new Response(JSON.stringify({
          error: "Invalid or expired token",
          details: error.message
        }), {
          status: 401,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else {
      console.log("Public request detected (isPublic=true), skipping JWT verification.");
    }
    // --- End JWT Verification ---
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      console.error("Missing OpenAI API key in environment variables");
      throw new Error('OpenAI API key is not configured');
    }
    // Parameters are already parsed into requestBody
    const { agent, messages, conversationId, rules = [], knowledgeItems = [], previousResponseId = null, agentChatUser = null } = requestBody;
    // Validate required parameters
    if (!agent || !agent.id || !messages || !messages.length) {
      console.error("Missing required parameters:", {
        agent_id: agent?.id,
        messages_provided: !!messages && messages.length > 0
      });
      throw new Error('Missing required parameters: agent or messages');
    }
    
    // Log web search settings for debugging
    console.log("Web Search Settings:", {
      allow_web_search: agent.allow_web_search,
      type: typeof agent.allow_web_search,
      organization_website: agent.organization?.website || agent.organizations?.website || null
    });
    
    // --- Authorization Check --- 
    // Add your specific authorization logic here. Example: Check if the authenticated user's 
    // organization matches the agent's organization_id or if the user created the agent.
    if (!isPublic && user) {
      // Example check (replace with your actual logic):
      // const userOrgId = user.app_metadata?.organization_id; // Assuming org ID is in metadata
      // if (agent.organization_id !== userOrgId && agent.created_by !== user.id) { 
      const isAuthorized = true; // Placeholder - IMPLEMENT YOUR CHECK
      if (!isAuthorized) {
        console.error(`Authorization failed: User ${user.id} tried to access agent ${agent.id}`);
        return new Response(JSON.stringify({
          error: "Unauthorized to access this agent"
        }), {
          status: 403,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
      console.log(`User ${user.id} authorized for agent ${agent.id}`);
    } else if (!isPublic && !user) {
      // This case should technically be caught by JWT verification failure, but added for safety
      console.error(`Internal request for agent ${agent.id} but no authenticated user found.`);
      return new Response(JSON.stringify({
        error: "Authentication required for internal agent access"
      }), {
        status: 401,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }
    // --- End Authorization Check --- 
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
    const lastUserMessage = messages.filter((m)=>m.type === 'user').pop();
    if (!lastUserMessage) {
      throw new Error('No user message found in the conversation');
    }
    console.log("Latest user message:", lastUserMessage.content);
    // Build system message with all context
    console.log("Building system message with context");
    const systemMessage = await buildSystemMessage(agent, rules, knowledgeItems);
    console.log("System message length:", systemMessage.length);
    const openAIRequestBody = {
      model: 'gpt-4o',
      temperature: 0.35,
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
        conversation_id: conversationId ?? 'unknown',
        agent_id: agent.id,
        is_public: isPublic ? "true" : "false"
      }
    };

    // Add user information if available
    const userInfoString = formatUserInformation(agentChatUser);
    if (userInfoString) {
      console.log("Adding user information to request:", userInfoString);
      openAIRequestBody.input.push({
        type: "message",
        role: "developer",
        content: userInfoString
      });
    }

    // If using previous response ID, add it and only send the latest user message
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
      messages.forEach((msg)=>{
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
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(openAIRequestBody)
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
        data.output.forEach((item, index)=>{
          console.log(`[${index}] Type: ${item.type}, Content type: ${typeof item.content}, Role: ${item.role || 'n/a'}`);
          // For deeper debugging of complex content structures
          if (item.content && Array.isArray(item.content)) {
            console.log(`    Content items (${item.content.length}):`);
            item.content.forEach((contentItem, cIdx)=>{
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
    let usage = null; // Correct type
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
    return new Response(JSON.stringify(clientResponse), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error("Error in chat-with-agent function:", error);
    // Create detailed error response
    return new Response(JSON.stringify({
      error: error.message || 'An unexpected error occurred',
      timestamp: new Date().toISOString(),
      details: error.stack || 'No stack trace available'
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
});
