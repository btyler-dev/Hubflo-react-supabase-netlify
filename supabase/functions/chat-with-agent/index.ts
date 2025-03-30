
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
    
    // Add agent tone of voice
    const toneOfVoice = agent.tone_of_voice || 
                        agent.organizations?.tone_of_voice || 
                        agent.organization?.tone_of_voice;
    if (toneOfVoice) {
      systemMessage += `\n\nPlease use a ${toneOfVoice} tone of voice in your responses.`;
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

    // Add instructions for proper markdown formatting
    systemMessage += "\n\nFormat your responses using proper markdown: Use **bold** for emphasis, bullet points (- or *) for lists, line breaks for readability, and organize content into paragraphs. Make your content well-structured and easy to read.";

    // Add instructions for providing follow-up suggestions
    systemMessage += "\n\nAfter providing your main answer, suggest up to 3 follow-up questions or topics that the user might want to explore next. Wrap each follow-up suggestion in <f> tags. For example: '<f>What are your hours?</f>', '<f>Do you offer delivery?</f>'. Keep your follow-up suggestions concise and relevant to the preceding conversation.";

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

    // Do not add thread_id if using gpt-4o-mini as this parameter is not supported
    // The previousResponseId is only used for maintaining conversation continuity in select models
    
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
