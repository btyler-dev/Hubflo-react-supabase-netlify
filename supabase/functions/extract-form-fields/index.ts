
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
    // Get OpenAI API key
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Parse request
    const { conversationId, agentId } = await req.json();
    
    if (!conversationId || !agentId) {
      throw new Error('Missing required parameters: conversationId or agentId');
    }

    // Create Supabase client using environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase credentials not available');
    }

    // Fetch the conversation messages
    const messagesResponse = await fetch(
      `${supabaseUrl}/rest/v1/messages?conversation_id=eq.${conversationId}&order=created_at.asc&select=*`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      }
    );
    
    if (!messagesResponse.ok) {
      throw new Error(`Failed to fetch conversation messages: ${await messagesResponse.text()}`);
    }
    
    const messages = await messagesResponse.json();

    // Fetch form fields for this agent
    const fieldsResponse = await fetch(
      `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agentId}&select=*&order=position`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
        }
      }
    );
    
    if (!fieldsResponse.ok) {
      throw new Error(`Failed to fetch form fields: ${await fieldsResponse.text()}`);
    }
    
    const formFields = await fieldsResponse.json();
    
    if (!formFields || formFields.length === 0) {
      console.log("No form fields found for this agent");
      return new Response(
        JSON.stringify({ message: 'No form fields to extract' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Format the conversation for OpenAI
    const formattedMessages = [
      {
        role: 'system',
        content: `You are an AI that extracts specific information from conversations. 
        Your task is to analyze the conversation and extract values for the following form fields:
        
        ${formFields.map(field => `- ${field.title} (${field.field_key}): ${field.description || 'No description'}`).join('\n')}
        
        Return only the field values that you can confidently extract from the conversation. 
        If you cannot find a value for a field, leave it empty.`
      }
    ];
    
    // Add conversation messages
    messages.forEach(msg => {
      formattedMessages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    });
    
    // Create functionCall to extract form field values
    const functionDefinition = {
      name: "extract_form_fields",
      description: "Extract form field values from the conversation",
      parameters: {
        type: "object",
        properties: Object.fromEntries(
          formFields.map(field => [
            field.field_key, 
            { 
              type: "string", 
              description: `The value for ${field.title} field${field.description ? ': ' + field.description : ''}` 
            }
          ])
        ),
        required: formFields.filter(f => f.is_required).map(f => f.field_key)
      }
    };

    // Call OpenAI API to extract form field values
    const openAIResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: formattedMessages,
        tools: [{ type: "function", function: functionDefinition }],
        tool_choice: { type: "function", function: { name: "extract_form_fields" } }
      }),
    });

    if (!openAIResponse.ok) {
      const errorText = await openAIResponse.text();
      throw new Error(`OpenAI API error: ${errorText}`);
    }

    const openAIData = await openAIResponse.json();
    
    // Extract the tool calls from the response
    const toolCalls = openAIData.choices[0]?.message?.tool_calls;
    
    if (!toolCalls || toolCalls.length === 0) {
      throw new Error('No tool calls found in OpenAI response');
    }
    
    // Extract the form field values
    const extractedValues = JSON.parse(toolCalls[0].function.arguments);
    console.log("Extracted form field values:", extractedValues);
    
    // Save the extracted values to the database
    const formFieldEntries = Object.entries(extractedValues).filter(([_, value]) => value);
    
    const results = [];
    
    for (const [fieldKey, fieldValue] of formFieldEntries) {
      const field = formFields.find(f => f.field_key === fieldKey);
      
      if (field && fieldValue) {
        // Check if a value already exists
        const checkResponse = await fetch(
          `${supabaseUrl}/rest/v1/conversation_field_values?conversation_id=eq.${conversationId}&field_id=eq.${field.id}&select=id`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`
            }
          }
        );
        
        if (!checkResponse.ok) {
          throw new Error(`Failed to check existing field values: ${await checkResponse.text()}`);
        }
        
        const existingValues = await checkResponse.json();
        
        let result;
        
        if (existingValues.length > 0) {
          // Update existing value
          const updateResponse = await fetch(
            `${supabaseUrl}/rest/v1/conversation_field_values?id=eq.${existingValues[0].id}`,
            {
              method: 'PATCH',
              headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                value: fieldValue,
                updated_at: new Date().toISOString()
              })
            }
          );
          
          if (!updateResponse.ok) {
            throw new Error(`Failed to update field value: ${await updateResponse.text()}`);
          }
          
          result = { field: fieldKey, status: 'updated' };
        } else {
          // Insert new value
          const insertResponse = await fetch(
            `${supabaseUrl}/rest/v1/conversation_field_values`,
            {
              method: 'POST',
              headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                conversation_id: conversationId,
                field_id: field.id,
                value: fieldValue
              })
            }
          );
          
          if (!insertResponse.ok) {
            throw new Error(`Failed to insert field value: ${await insertResponse.text()}`);
          }
          
          result = { field: fieldKey, status: 'inserted' };
        }
        
        results.push(result);
      }
    }
    
    return new Response(
      JSON.stringify({
        message: 'Form field values extracted successfully',
        results: results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in extract-form-fields function:', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'An error occurred',
        stack: error.stack || 'No stack trace available'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
