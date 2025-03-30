
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Credentials': 'true'
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Debugging: Log headers to help identify issues
  const reqHeaders = Object.fromEntries(req.headers.entries());
  console.log("Received headers:", {
    hasAuth: !!reqHeaders.authorization,
    hasApiKey: !!reqHeaders.apikey,
    method: req.method,
    contentType: reqHeaders["content-type"],
    cookie: !!reqHeaders.cookie
  });

  try {
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key is not configured');
    }

    // Parse the request body
    const requestData = await req.json();
    const { messages, agent, organization, conversationId, previousResponseId, isPublic = false, rules = [], knowledgeItems = [] } = requestData;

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
    if (organization?.tone_of_voice) {
      developerPrompt += `\n\nTONE OF VOICE:\n${organization.tone_of_voice}`;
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
- Use code blocks with backticks for code, commands, or technical content.
- Use > blockquotes for important notes or callouts.
- Format tables with | and - when presenting tabular data.
- Use links with [text](URL) format when referencing websites.`;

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
      rules.forEach(rule => {
        input.push({
          role: 'system',
          content: `RULE: ${rule.when_condition} → ${rule.then_action}`
        });
      });
    }
    
    // STEP 3.4: Knowledge Items (text-based only for now)
    if (knowledgeItems && knowledgeItems.length > 0) {
      const snippets = knowledgeItems
        .filter(item => item.is_active && item.type === 'snippet' && item.content);
        
      if (snippets.length > 0) {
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
        const linksContent = links.map(link => 
          `${link.title}: ${link.url}${link.description ? ` - ${link.description}` : ''}`
        ).join('\n');
        
        input.push({
          role: 'system',
          content: `RELEVANT LINKS:\n${linksContent}`
        });
      }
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
    const requestBody = {
      model: 'gpt-4o-mini',  // Can be upgraded to gpt-4o for more complex cases
      input: input,
      temperature: 0.7,
      max_output_tokens: 1000,
      stream: true, // Enable streaming for responses
    };

    // Add previousResponseId if provided
    if (previousResponseId) {
      requestBody.previous_response_id = previousResponseId;
    }

    console.log("Sending request to OpenAI Responses API with structure:", {
      model: requestBody.model,
      input_count: requestBody.input.length,
      has_previous_response_id: !!previousResponseId,
      streaming: true
    });

    // Set up streaming
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();

    // Initiate the OpenAI API call with streaming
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

    // Ensure the response body exists
    if (!response.body) {
      throw new Error("Response body is null");
    }

    // Variables to collect the complete response
    let fullResponse = "";
    let responseId = null;
    let usageData = null;

    // Process the stream
    (async () => {
      try {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        // Send initial event to establish the connection
        await writer.write(encoder.encode("event: start\ndata: {}\n\n"));

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(5).trim();
              
              // Check if the stream is done
              if (data === "[DONE]") {
                console.log("Stream completed");
                continue;
              }

              try {
                const parsedData = JSON.parse(data);
                
                // Store the response ID when available
                if (parsedData.id && !responseId) {
                  responseId = parsedData.id;
                  console.log(`Got response ID: ${responseId}`);
                }

                // Store usage data when available
                if (parsedData.usage && !usageData) {
                  usageData = parsedData.usage;
                }

                // Extract the text content
                if (parsedData.output && 
                    parsedData.output[0] && 
                    parsedData.output[0].content && 
                    parsedData.output[0].content[0] &&
                    parsedData.output[0].content[0].text) {
                  
                  const textContent = parsedData.output[0].content[0].text;
                  fullResponse += textContent;
                  
                  // Send the chunk to the client
                  const chunkEvent = {
                    type: "chunk",
                    content: textContent
                  };
                  
                  await writer.write(encoder.encode(`data: ${JSON.stringify(chunkEvent)}\n\n`));
                }
              } catch (e) {
                console.error("Error parsing stream data:", e);
                console.log("Problematic data:", data);
              }
            }
          }
        }

        // Send the final complete response with metadata
        const finalEvent = {
          type: "complete",
          response: fullResponse,
          responseId: responseId,
          usage: usageData
        };
        
        await writer.write(encoder.encode(`data: ${JSON.stringify(finalEvent)}\n\n`));
        
        // Save the message to the database
        if (conversationId) {
          try {
            const supabaseAdminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
            const supabaseUrl = Deno.env.get('SUPABASE_URL');
            
            if (supabaseAdminKey && supabaseUrl) {
              const supabaseAdmin = createClient(supabaseUrl, supabaseAdminKey);
              
              await supabaseAdmin
                .from('messages')
                .insert({
                  conversation_id: conversationId,
                  content: fullResponse,
                  role: 'assistant',
                  openai_message_id: responseId
                });
              
              console.log("Message saved to database");
            }
          } catch (error) {
            console.error("Error saving message to database:", error);
          }
        }
      } catch (error) {
        console.error("Stream processing error:", error);
        
        // Send error event to client
        const errorEvent = {
          type: "error",
          error: error.message || "Unknown streaming error occurred"
        };
        
        await writer.write(encoder.encode(`data: ${JSON.stringify(errorEvent)}\n\n`));
      } finally {
        await writer.close();
      }
    })();

    // Return the stream response
    return new Response(readable, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    });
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

// Helper function to create a Supabase client
const createClient = (supabaseUrl, supabaseKey) => {
  return {
    from: (table) => ({
      insert: (data) => {
        return fetch(`${supabaseUrl}/rest/v1/${table}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify(data),
        });
      },
      update: (data) => {
        return fetch(`${supabaseUrl}/rest/v1/${table}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify(data),
        });
      },
      select: () => ({ eq: () => ({ single: () => {} }) }),
    }),
  };
};
