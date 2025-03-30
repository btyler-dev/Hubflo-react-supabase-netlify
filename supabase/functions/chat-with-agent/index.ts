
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
      throw new Error('OpenAI API key is not configured');
    }

    const { messages, agent, organization, conversationId, previousResponseId, isPublic = false, rules = [], knowledgeItems = [] } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      throw new Error('Invalid messages format');
    }

    // Log request details to help with debugging
    console.log("Processing chat request:", {
      agent_id: agent.id,
      conversation_id: conversationId,
      is_public: isPublic,
      message_count: messages.length,
      organization: organization ? "provided" : "not provided",
      rules_count: rules.length,
      knowledge_items_count: knowledgeItems.length
    });

    // Determine if this is the first message in the conversation
    const isFirstMessage = messages.length === 1 && messages[0].type === 'user';
    
    // Format input messages for the Responses API
    const input = [];
    
    // STEP 2: Build the developer block (core AI personality)
    let developerPrompt = `You are ${agent.agent_name || agent.title}, an AI assistant.`;
    if (organization?.name) {
      developerPrompt += ` You were created by ${organization.name}.`;
    }
    if (organization?.general_instructions) {
      developerPrompt += `\n\nGENERAL INSTRUCTIONS:\n${organization.general_instructions}`;
    }
    if (agent.instructions) {
      developerPrompt += `\n\nAGENT-SPECIFIC INSTRUCTIONS:\n${agent.instructions}`;
    }
    if (organization?.general_restrictions || agent.restrictions) {
      developerPrompt += `\n\nRESTRICTIONS — NEVER DO THESE THINGS:\n`;
      if (organization?.general_restrictions) developerPrompt += `- ${organization.general_restrictions}\n`;
      if (agent.restrictions) developerPrompt += `- ${agent.restrictions}\n`;
    }
    
    // Add instruction to format responses in Markdown
    developerPrompt += `\n\nFORMATTING INSTRUCTIONS:
- Always format your responses using Markdown syntax.
- Use headings (# ## ###) for organizing information.
- Use **bold** for emphasis and important points.
- Use *italics* for subtle emphasis.
- Use bullet points or numbered lists where appropriate.
- Use proper paragraph breaks for readability.
- For bullet lists, start lines with hyphens (-) or asterisks (*).
- For numbered lists, use 1. 2. 3. format.
- Use code blocks with backticks for code, commands, or technical content.
- Use > blockquotes for important notes or callouts.
- Format tables with | and - when presenting tabular data.
- Use links with [text](URL) format when referencing websites.
- Always structure your response with proper paragraphs, don't just use bold text.`;

    input.push({
      role: 'developer',
      content: developerPrompt
    });
    
    // STEP 3.1: Build Organization Profile system block
    if (organization) {
      input.push({
        role: 'system',
        content: `ABOUT THE ORGANIZATION:
Name: ${organization.name || 'Not specified'}
Description: ${organization.description || 'N/A'}
Services: ${organization.services_overview || 'N/A'}
Business Info: ${organization.business_overview || 'N/A'}
${organization.contact_info?.email ? `Email: ${organization.contact_info.email}` : ''}
${organization.contact_info?.phone ? `Phone: ${organization.contact_info.phone}` : ''}
${organization.website ? `Website: ${organization.website}` : ''}`
      });
    }
    
    // STEP 3.2: Agent Additional Info
    if (agent.business_overview || agent.services_overview || agent.important_instructions || agent.contact_info) {
      input.push({
        role: 'system',
        content: `ABOUT THIS AGENT:
${agent.business_overview ? `Business Overview: ${agent.business_overview}` : ''}
${agent.services_overview ? `\nServices: ${agent.services_overview}` : ''}
${agent.important_instructions ? `\nImportant Notes: ${agent.important_instructions}` : ''}
${agent.contact_info?.email ? `\nContact: ${agent.contact_info.email}` : ''}`
      });
    }
    
    // STEP 3.3: Rules
    if (rules && rules.length > 0) {
      console.log(`Adding ${rules.length} rules to the prompt`);
      rules.forEach(rule => {
        input.push({
          role: 'system',
          content: `RULE: ${rule.when_condition} → ${rule.then_action}`
        });
      });
    } else {
      console.log("No rules to add to the prompt");
    }
    
    // STEP 3.4: Knowledge Items (text-based only for now)
    if (knowledgeItems && knowledgeItems.length > 0) {
      console.log(`Adding ${knowledgeItems.length} knowledge items to the prompt`);
      const snippets = knowledgeItems
        .filter(item => item.is_active && item.type === 'snippet' && item.content);
        
      if (snippets.length > 0) {
        console.log(`Found ${snippets.length} text snippets to add`);
        snippets.forEach(item => {
          input.push({
            role: 'system',
            content: `KNOWLEDGE: ${item.title}\n${item.content}`
          });
        });
      }
      
      // Add links as additional knowledge
      const links = knowledgeItems
        .filter(item => item.is_active && item.type === 'link' && item.url);
        
      if (links.length > 0) {
        console.log(`Found ${links.length} links to add`);
        const linksContent = links.map(link => 
          `${link.title}: ${link.url}${link.description ? ` - ${link.description}` : ''}`
        ).join('\n');
        
        input.push({
          role: 'system',
          content: `RELEVANT LINKS:\n${linksContent}`
        });
      }
    } else {
      console.log("No knowledge items to add to the prompt");
    }
    
    // STEP 4: Add welcome message as first assistant message if this is the first message in the conversation
    if (isFirstMessage && agent.welcome_message) {
      // Skip adding welcome message if it's already in the UI (it's handled by the frontend)
      // This prevents duplication of the welcome message in the conversation
      console.log("First message in conversation, welcome message will be shown in UI");
    }
    
    // STEP 5: Add live conversation history
    messages.forEach(msg => {
      input.push({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    });

    // Create request body for OpenAI Responses API
    const requestBody: any = {
      model: 'gpt-4o-mini',  // Can be upgraded to gpt-4o for more complex cases
      input: input,
      temperature: 0.7,
      max_output_tokens: 1000,
    };

    // Add previousResponseId if provided and is valid
    // Skip mock response IDs (used for testing/local development)
    if (previousResponseId && !previousResponseId.startsWith('mock-response-id')) {
      requestBody.previous_response_id = previousResponseId;
      console.log(`Using previous response ID: ${previousResponseId}`);
    } else if (previousResponseId) {
      console.log(`Skipping mock previous response ID: ${previousResponseId}`);
    }

    console.log("Sending request to OpenAI Responses API with structure:", {
      model: requestBody.model,
      input_count: requestBody.input.length,
      has_previous_response_id: !!requestBody.previous_response_id
    });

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
