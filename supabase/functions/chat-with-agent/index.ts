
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

    const { messages, agent, conversationId, previousResponseId } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      throw new Error('Invalid messages format');
    }

    // Prepare system instructions from agent data
    let systemInstructions = "You are a helpful AI assistant.";
    
    if (agent) {
      systemInstructions = `You are ${agent.agent_name || agent.title}, an AI assistant.`;
      
      if (agent.description) {
        systemInstructions += ` ${agent.description}`;
      }
      
      if (agent.instructions) {
        systemInstructions += ` ${agent.instructions}`;
      }
      
      if (agent.restrictions) {
        systemInstructions += ` RESTRICTIONS: ${agent.restrictions}`;
      }
      
      if (agent.important_instructions) {
        systemInstructions += ` IMPORTANT: ${agent.important_instructions}`;
      }
    }
    
    // Format user input for the Responses API
    const userInput = messages.map(msg => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));

    // Create request body for OpenAI Responses API
    const requestBody = {
      model: 'gpt-4o-mini',
      instructions: systemInstructions,
      input: userInput,
      temperature: 0.7,
      max_output_tokens: 1000,
    };

    // Add previousResponseId if provided
    if (previousResponseId) {
      requestBody.previous_response_id = previousResponseId;
    }

    console.log("Sending request to OpenAI Responses API with body:", JSON.stringify(requestBody));

    // Call OpenAI Responses API
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("OpenAI API error:", errorData);
      throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    // Extract assistant response from the new response format
    const assistantResponse = data.output[0].content[0].text;
    // Get the response ID for conversation persistence
    const responseId = data.id;

    return new Response(
      JSON.stringify({ 
        response: assistantResponse,
        responseId: responseId,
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
