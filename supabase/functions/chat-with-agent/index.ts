
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key is not configured');
    }

    const { messages, agent, conversationId } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      throw new Error('Invalid messages format');
    }

    // Format messages for OpenAI
    const formattedMessages = [];
    
    // Add system message with agent instructions if available
    let systemMessage = "You are a helpful AI assistant.";
    
    if (agent) {
      systemMessage = `You are ${agent.agent_name || agent.title}, an AI assistant.`;
      
      if (agent.description) {
        systemMessage += ` ${agent.description}`;
      }
      
      if (agent.instructions) {
        systemMessage += ` ${agent.instructions}`;
      }
      
      if (agent.restrictions) {
        systemMessage += ` RESTRICTIONS: ${agent.restrictions}`;
      }
      
      if (agent.important_instructions) {
        systemMessage += ` IMPORTANT: ${agent.important_instructions}`;
      }
    }
    
    formattedMessages.push({
      role: "system",
      content: systemMessage
    });
    
    // Add conversation history
    messages.forEach(msg => {
      formattedMessages.push({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    });

    console.log("Sending request to OpenAI with messages:", formattedMessages);

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: formattedMessages,
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("OpenAI API error:", errorData);
      throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const assistantResponse = data.choices[0].message.content;
    // Get the message ID if available
    const messageId = data.id || null;

    return new Response(
      JSON.stringify({ 
        response: assistantResponse,
        messageId,
        usage: data.usage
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
    
    return new Response(
      JSON.stringify({ error: error.message || 'An unexpected error occurred' }),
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
