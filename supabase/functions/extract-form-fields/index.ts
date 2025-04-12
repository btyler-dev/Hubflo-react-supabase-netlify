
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
      console.error("Missing OpenAI API key");
      throw new Error('OpenAI API key is not configured');
    }

    // Parse request body
    const { conversationId, agentId } = await req.json();
    
    if (!conversationId) {
      throw new Error('Missing conversation ID');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase credentials');
    }

    console.log(`Processing form field extraction for conversation: ${conversationId}`);
    
    // First, fetch information about the agent if agentId was not provided
    let targetAgentId = agentId;
    if (!targetAgentId) {
      console.log("No agent ID provided, fetching from conversation");
      
      const conversationResponse = await fetch(
        `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}&select=agent_id`,
        {
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'apikey': supabaseKey
          }
        }
      );
      
      if (!conversationResponse.ok) {
        throw new Error(`Failed to fetch conversation: ${await conversationResponse.text()}`);
      }
      
      const conversationData = await conversationResponse.json();
      if (!conversationData || conversationData.length === 0) {
        throw new Error(`Conversation not found: ${conversationId}`);
      }
      
      targetAgentId = conversationData[0].agent_id;
      console.log(`Fetched agent ID from conversation: ${targetAgentId}`);
    }

    // Fetch form fields for the agent
    const formFieldsResponse = await fetch(
      `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${targetAgentId}&order=position.asc`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        }
      }
    );

    if (!formFieldsResponse.ok) {
      throw new Error(`Failed to fetch form fields: ${await formFieldsResponse.text()}`);
    }

    const formFields = await formFieldsResponse.json();
    console.log(`Found ${formFields.length} form fields for agent ${targetAgentId}`);

    // Fetch all messages from the conversation
    const messagesResponse = await fetch(
      `${supabaseUrl}/rest/v1/messages?conversation_id=eq.${conversationId}&order=created_at.asc`,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey
        }
      }
    );

    if (!messagesResponse.ok) {
      throw new Error(`Failed to fetch messages: ${await messagesResponse.text()}`);
    }

    const messages = await messagesResponse.json();
    console.log(`Fetched ${messages.length} messages from conversation ${conversationId}`);

    if (messages.length === 0) {
      throw new Error('No messages found in the conversation');
    }

    // Format conversation for the AI to analyze
    const formattedConversation = messages.map(msg => {
      return {
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      };
    });

    // Create a formatted list of form fields for the prompt
    const formattedFields = formFields.map(field => {
      return {
        field_id: field.id,
        field_key: field.field_key,
        title: field.title,
        is_required: field.is_required
      };
    });

    // First, extract field values from the conversation
    let extractedFields = {};
    let fieldValues = [];
    
    if (formFields.length > 0) {
      // Create detailed system message that explains what to extract
      const requiredFields = formFields.filter(f => f.is_required).map(f => f.title).join(", ");
      const systemMessage = `
You are a form field extraction assistant. Your task is to extract specific information from a conversation between a user and an AI assistant.

Please analyze the conversation and extract values for the following form fields:
${formFields.map(field => `- ${field.title}${field.is_required ? ' (Required)' : ''}: ${field.field_key}`).join('\n')}

For each field, provide the exact value found in the conversation, or "Not provided" if the information wasn't given.
Return your response in JSON format with field_key as properties.

The following fields are REQUIRED: ${requiredFields || "None"}
If any required fields are missing, note that the conversation may not have completed properly.
      `;

      // Call OpenAI API to extract field values from the conversation
      const openAIResponse = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openAIApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          input: [
            {
              type: "message",
              role: "developer",
              content: systemMessage
            },
            ...formattedConversation.map(msg => ({
              type: "message",
              role: msg.role,
              content: msg.content
            }))
          ],
          text: {
            format: {
              type: "json_object"  // Fixed: Use 'json_object' instead of 'json'
            }
          }
        }),
      });

      if (!openAIResponse.ok) {
        const errorText = await openAIResponse.text();
        throw new Error(`OpenAI API error: ${errorText}`);
      }

      const aiData = await openAIResponse.json();
      
      // Extract content from the Responses API format
      const assistantMessage = aiData.output?.find(item => 
        item.type === 'message' && item.role === 'assistant'
      );
      
      if (!assistantMessage) {
        throw new Error("No assistant message in OpenAI response");
      }
      
      const textContent = assistantMessage.content?.find(content => 
        content.type === 'output_text'
      );
      
      const extractedContent = textContent?.text || '';
      
      console.log("AI response received with extracted fields");

      // Parse the JSON response from the AI
      try {
        extractedFields = JSON.parse(extractedContent);
      } catch (e) {
        console.error("Failed to parse AI response as JSON:", e);
        console.log("Raw AI response:", extractedContent);
        extractedFields = {}; // Fallback to empty object
      }

      console.log("Extracted field values:", extractedFields);

      // Store the extracted values in the database
      fieldValues = [];

      for (const field of formFields) {
        const extractedValue = extractedFields[field.field_key];
        
        if (extractedValue && extractedValue !== "Not provided") {
          console.log(`Storing value for field ${field.field_key}: ${extractedValue}`);
          
          // Create or update field value
          const fieldValueResponse = await fetch(
            `${supabaseUrl}/rest/v1/conversation_field_values`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'apikey': supabaseKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
              },
              body: JSON.stringify({
                conversation_id: conversationId,
                field_id: field.id,
                value: extractedValue
              })
            }
          );

          if (!fieldValueResponse.ok) {
            console.error(`Failed to store field value for ${field.field_key}: ${await fieldValueResponse.text()}`);
          } else {
            const fieldValueData = await fieldValueResponse.json();
            fieldValues.push(fieldValueData[0]);
          }
        } else {
          console.log(`No value found for field ${field.field_key}`);
        }
      }
    }

    // Generate a summary of the conversation
    const summarySystemMessage = `
You are a conversation summarizer. Your task is to create a concise summary of the following conversation between a user and an AI assistant.

Provide a summary with bullet points focusing primarily on:
1. The main user requests/questions
2. Key information the user provided
3. Important decisions made during the conversation
4. Action items or next steps agreed upon

Make the summary brief but comprehensive, capturing the essence of the conversation in 3-5 bullet points.
`;

    console.log("Generating conversation summary...");
    
    const summaryResponse = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        input: [
          {
            type: "message",
            role: "developer",
            content: summarySystemMessage
          },
          ...formattedConversation.map(msg => ({
            type: "message",
            role: msg.role,
            content: msg.content
          }))
        ]
      }),
    });

    if (!summaryResponse.ok) {
      const errorText = await summaryResponse.text();
      console.error(`Error generating summary: ${errorText}`);
      throw new Error(`Error generating conversation summary: ${errorText}`);
    }

    const summaryData = await summaryResponse.json();
    
    // Extract content from the Responses API format
    const summaryAssistantMessage = summaryData.output?.find(item => 
      item.type === 'message' && item.role === 'assistant'
    );
    
    if (!summaryAssistantMessage) {
      throw new Error("No assistant message in summary response");
    }
    
    const summaryTextContent = summaryAssistantMessage.content?.find(content => 
      content.type === 'output_text'
    );
    
    const conversationSummary = summaryTextContent?.text || '';
    
    console.log("Generated conversation summary:", conversationSummary);
    
    // Store the summary in the conversations table
    const updateSummaryResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'apikey': supabaseKey,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          summary: conversationSummary
        })
      }
    );
    
    if (!updateSummaryResponse.ok) {
      console.error(`Failed to store conversation summary: ${await updateSummaryResponse.text()}`);
    } else {
      console.log("Successfully stored conversation summary");
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        extractedFields: extractedFields,
        storedValues: fieldValues,
        summary: conversationSummary
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("Error in extract-form-fields function:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'An unexpected error occurred',
        success: false
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
