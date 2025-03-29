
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

    const { messages, agent, organization, conversationId, previousResponseId, isPublic = false } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      throw new Error('Invalid messages format');
    }

    // Log request details to help with debugging
    console.log("Processing chat request:", {
      agent_id: agent.id,
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length
    });

    // Determine if this is the first message in the conversation
    const isFirstMessage = messages.length === 1 && messages[0].type === 'user';
    
    // Prepare core agent instructions
    let instructions = `You are ${agent.agent_name || agent.title}, an AI assistant.`;
    
    // Add organization name if available
    if (organization?.name) {
      instructions += ` You were created by ${organization.name}.`;
    }
    
    // Add agent instructions if available
    if (agent.instructions) {
      instructions += `\n\n${agent.instructions}`;
    }
    
    // Add important instructions with emphasis
    if (agent.important_instructions) {
      instructions += `\n\nIMPORTANT INSTRUCTIONS YOU MUST FOLLOW:\n${agent.important_instructions}`;
    }
    
    // Add restrictions with emphasis
    if (agent.restrictions) {
      instructions += `\n\nRESTRICTIONS - NEVER DO THESE THINGS:\n${agent.restrictions}`;
    }
    
    // Format input messages for the Responses API
    const input = [];
    
    // Add organization information as a system message if available
    if (organization) {
      input.push({
        role: 'system',
        content: `ABOUT THE ORGANIZATION:
Organization: ${organization.name || 'Not specified'}
Description: ${organization.description || 'Not specified'}
Services: ${organization.services_overview || 'Not specified'}
Business Information: ${organization.business_overview || 'Not specified'}
${organization.contact_info ? `Contact Information: ${JSON.stringify(organization.contact_info)}` : ''}
${organization.website ? `Website: ${organization.website}` : ''}
${organization.tone_of_voice ? `\nTONE OF VOICE:\n${organization.tone_of_voice}` : ''}`
      });
    }
    
    // Add welcome message as first assistant message if this is the first message in the conversation
    if (isFirstMessage && agent.welcome_message) {
      // Skip adding welcome message if it's already in the UI (it's handled by the frontend)
      // This prevents duplication of the welcome message in the conversation
      console.log("First message in conversation, welcome message will be shown in UI");
    }
    
    // Convert messages from the frontend format to the Responses API format
    messages.forEach(msg => {
      input.push({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    });

    // Create request body for OpenAI Responses API
    const requestBody = {
      model: 'gpt-4o-mini',
      instructions: instructions,
      input: input,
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
