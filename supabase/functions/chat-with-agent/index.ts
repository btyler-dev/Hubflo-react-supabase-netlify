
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
      previousResponseId,
      agentChatUser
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

    // Prepare system message based on organization context if available
    let systemMessage = "You are a helpful assistant.";
    
    if (agent.instructions) {
      systemMessage = agent.instructions;
    }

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
    const openAIRequestBody = {
      model: 'gpt-4o-mini',
      messages: formattedMessages,
      temperature: 0.7,
      max_tokens: 1000,
    };

    // Add previous response ID if available for thread continuity
    if (previousResponseId && previousResponseId.startsWith('resp_')) {
      console.log(`Using previous response ID: ${previousResponseId}`);
      openAIRequestBody.thread_id = previousResponseId;
    }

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

    // Extract assistant response
    const assistantResponse = data.choices[0].message.content;
    const responseId = data.id || null;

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
        response: assistantResponse,
        conversation_id: conversationId,
        responseId: responseId,
        usage: usage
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
