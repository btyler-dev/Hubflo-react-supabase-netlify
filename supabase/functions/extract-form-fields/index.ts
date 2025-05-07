import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAIApiKey) {
      console.error("Missing OpenAI API key");
      throw new Error("OpenAI API key is not configured");
    }

    const { conversationId, agentId, format = "json_object" } = await req.json();

    console.log(
      `extract-form-fields: Starting extraction process for conversation: ${conversationId}, agent: ${
        agentId || "not provided"
      }`
    );

    if (!conversationId) {
      throw new Error("Missing conversation ID");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      console.error("extract-form-fields: Missing Supabase credentials");
      throw new Error("Missing Supabase credentials");
    }

    console.log(
      `extract-form-fields: Processing form field extraction for conversation: ${conversationId}`
    );

    let targetAgentId = agentId;
    if (!targetAgentId) {
      console.log("No agent ID provided, fetching from conversation");

      const conversationResponse = await fetch(
        `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}&select=agent_id`,
        {
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            apikey: supabaseKey,
          },
        }
      );

      if (!conversationResponse.ok) {
        throw new Error(
          `Failed to fetch conversation: ${await conversationResponse.text()}`
        );
      }

      const conversationData = await conversationResponse.json();
      if (!conversationData || conversationData.length === 0) {
        console.error(
          `extract-form-fields: Conversation not found: ${conversationId}`
        );
        throw new Error(`Conversation not found: ${conversationId}`);
      }

      targetAgentId = conversationData[0].agent_id;
      console.log(
        `extract-form-fields: Fetched agent ID from conversation: ${targetAgentId}`
      );
    }

    const formFieldsResponse = await fetch(
      `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${targetAgentId}&order=position.asc`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!formFieldsResponse.ok) {
      throw new Error(
        `Failed to fetch form fields: ${await formFieldsResponse.text()}`
      );
    }

    const formFields = await formFieldsResponse.json();
    console.log(
      `extract-form-fields: Found ${formFields.length} form fields for agent ${targetAgentId}`
    );
    if (formFields.length === 0) {
      console.log(
        "extract-form-fields: No form fields defined for this agent, skipping extraction"
      );
    }

    const messagesResponse = await fetch(
      `${supabaseUrl}/rest/v1/messages?conversation_id=eq.${conversationId}&order=created_at.asc`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!messagesResponse.ok) {
      throw new Error(
        `Failed to fetch messages: ${await messagesResponse.text()}`
      );
    }

    const messages = await messagesResponse.json();
    console.log(
      `extract-form-fields: Fetched ${messages.length} messages from conversation ${conversationId}`
    );

    if (messages.length === 0) {
      console.error(
        "extract-form-fields: No messages found in the conversation"
      );
      throw new Error("No messages found in the conversation");
    }

    const formattedConversation = messages.map((msg) => {
      return {
        role: msg.sender_type === "ai" ? "assistant" : "user",
        content: msg.content,
      };
    });

    let extractedFields = {};
    let extractedEntities = {};
    const fieldValues: Record<string, unknown>[] = [];

    if (formFields.length > 0) {
      const requiredFields = formFields
        .filter((f) => f.is_required)
        .map((f) => f.title)
        .join(", ");
      console.log(
        `extract-form-fields: Required fields: ${requiredFields || "None"}`
      );

      // Enhanced system message with better instructions for field extraction
      const systemMessage =
        "## ROLE\n" +
        "You are a data-extraction assistant specialized in identifying key information from conversations.\n\n" +
        "## INPUTS\n" +
        "<CONVERSATION>\n" +
        "# Array of messages, oldest → newest, each as:\n" +
        '# { role: "user" | "assistant", content: string }\n' +
        "{{conversation}}\n" +
        "</CONVERSATION>\n\n" +
        "<FIELDS>\n" +
        "# Analyze the conversation and extract values for the following form fields:\n" +
        "{{formFields}}\n" +
        "</FIELDS>\n\n" +
        'The following fields are REQUIRED: {{requiredFields || "None"}}\n' +
        "If a required field is missing, note that the conversation may not have completed properly.\n\n" +
        "## CONTEXT\n" +
        '\'sender_type\' values "ai" and "user" have already been mapped to roles\n' +
        '"assistant" and "user" in <CONVERSATION>; every AI message therefore\n' +
        'carries role "assistant".\n\n' +
        "## TASK\n" +
        "Return **only** a valid JSON object whose keys are the field id values\n" +
        "and whose values are the exact text found in the conversation for that\n" +
        'field. If the value is absent, return the literal string "Not provided".\n\n' +
        "## RULES\n" +
        "1. Search every message; ignore system/developer messages not in <CONVERSATION>.\n" +
        "2. Preserve user wording—no re-formatting or summarising.\n" +
        "3. Include **every** id from <FIELDS>.\n" +
        '4. Required fields missing from the chat must still appear with "Not provided".\n' +
        "5. If multiple potential values exist for a field, choose the most recent or most complete one.\n" +
        "6. **Output must be valid JSON and nothing else** (no code-blocks, no prose).\n\n" +
        "## OUTPUT EXAMPLE\n" +
        "{\n" +
        '  "abc-123": "John Smith",\n' +
        '  "def-456": "Not provided"\n' +
        "}";

      const openAIResponse = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o",
            response_format: {
              type: "json_object",
            },
            input: [
              {
                type: "message",
                role: "developer",
                content: systemMessage,
              },
              ...formattedConversation.map((msg) => ({
                type: "message",
                role: msg.role,
                content: msg.content,
              })),
            ],
            text: {
              format: {
                type: "json_object",
              },
            },
          }),
        }
      );

      if (!openAIResponse.ok) {
        const errorText = await openAIResponse.text();
        throw new Error(`OpenAI API error: ${errorText}`);
      }

      const aiData = await openAIResponse.json();

      const assistantMessage = aiData.output?.find(
        (item) => item.type === "message" && item.role === "assistant"
      );

      if (!assistantMessage) {
        throw new Error("No assistant message in OpenAI response");
      }

      const textContent = assistantMessage.content?.find(
        (content) => content.type === "output_text"
      );

      const extractedContent = textContent?.text || "";

      console.log("AI response received with extracted fields");

      try {
        extractedFields = JSON.parse(extractedContent);
        console.log(
          "extract-form-fields: Successfully parsed AI response as JSON"
        );
      } catch (e) {
        console.error(
          "extract-form-fields: Failed to parse AI response as JSON:",
          e
        );
        console.log("extract-form-fields: Raw AI response:", extractedContent);
        extractedFields = {};
      }

      console.log(
        "extract-form-fields: Extracted field values:",
        JSON.stringify(extractedFields)
      );

      // Process and store the extracted field values
      const fieldInsertPromises = formFields
        .filter(field => {
          const extractedValue = extractedFields[field.id];
          return extractedValue && extractedValue !== "Not provided";
        })
        .map(async (field) => {
          const extractedValue = extractedFields[field.id];
          
          try {
            const requestBody = {
              conversation_id: conversationId,
              field_id: field.id,
              value: extractedValue,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

            const fieldValueResponse = await fetch(
              `${supabaseUrl}/rest/v1/conversation_field_values`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${supabaseKey}`,
                  apikey: supabaseKey,
                  "Content-Type": "application/json",
                  Prefer: "return=representation",
                },
                body: JSON.stringify(requestBody),
              }
            );

            if (!fieldValueResponse.ok) {
              const errorText = await fieldValueResponse.text();
              console.error(
                `Failed to store field value for "${field.title}" (ID: ${field.id}): ${errorText}`
              );
              return null;
            }

            const fieldValueData = await fieldValueResponse.json();
            console.log(
              `SUCCESS: Value saved for field "${field.title}" (ID: ${field.id})`
            );
            return fieldValueData[0];
          } catch (saveError) {
            console.error(
              `Exception during save operation for field "${field.title}" (ID: ${field.id}):`,
              saveError
            );
            return null;
          }
        });

      const savedValues = await Promise.all(fieldInsertPromises);
      fieldValues.push(...savedValues.filter(Boolean));
    }

    // Entity extraction - extract named entities from the conversation
    const entityExtractionMessage = `
## ROLE
You are an entity extraction specialist.

## INPUT
<CONVERSATION>
# Array of messages, oldest → newest:
# { role:"user" | "assistant", content:string }
{{conversation}}
</CONVERSATION>

## TASK
Identify and extract named entities from the conversation. Look for:

1. People (names, titles)
2. Organizations (companies, institutions)
3. Locations (addresses, cities, countries)
4. Dates and Times (meetings, deadlines, appointments)
5. Contact Information (emails, phone numbers, websites)
6. Products or Services mentioned
7. Amounts (prices, quantities)

## OUTPUT FORMAT
Return a valid JSON object with these categories as keys. For each entity found,
include the exact text as it appears in the conversation.

Example:
{
  "people": ["John Smith", "Dr. Sarah Johnson"],
  "organizations": ["Acme Corp", "Stanford University"],
  "locations": ["123 Main St", "San Francisco", "California"],
  "dates_times": ["next Tuesday at 3pm", "January 15th, 2024"],
  "contact_info": ["john@example.com", "555-123-4567", "www.example.com"],
  "products_services": ["Premium Plan", "consulting services"],
  "amounts": ["$1,500", "3 licenses"]
}

If no entities are found in a category, include an empty array.
`;

    const entityResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        response_format: {
          type: "json_object",
        },
        input: [
          {
            type: "message",
            role: "developer",
            content: entityExtractionMessage,
          },
          ...formattedConversation.map((msg) => ({
            type: "message",
            role: msg.role,
            content: msg.content,
          })),
        ],
        text: {
          format: {
            type: "json_object",
          },
        },
      }),
    });

    if (!entityResponse.ok) {
      console.error(`Error extracting entities: ${await entityResponse.text()}`);
      // Continue with summary generation even if entity extraction fails
    } else {
      try {
        const entityData = await entityResponse.json();
        const entityAssistantMessage = entityData.output?.find(
          (item) => item.type === "message" && item.role === "assistant"
        );
        
        const entityTextContent = entityAssistantMessage?.content?.find(
          (content) => content.type === "output_text"
        );
        
        if (entityTextContent?.text) {
          extractedEntities = JSON.parse(entityTextContent.text);
          console.log("Extracted entities:", JSON.stringify(extractedEntities));
          
          // Store extracted entities in metadata field of conversation
          const updateEntityResponse = await fetch(
            `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${supabaseKey}`,
                apikey: supabaseKey,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                metadata: { extracted_entities: extractedEntities },
              }),
            }
          );
          
          if (!updateEntityResponse.ok) {
            console.error(`Failed to store entities: ${await updateEntityResponse.text()}`);
          } else {
            console.log("Entities stored in conversation metadata");
          }
        }
      } catch (entityError) {
        console.error("Error processing entity extraction:", entityError);
      }
    }

    // Enhanced summary generation with more structure and context
    const enhancedSummaryMessage = `
## ROLE
You are a conversation summarizer with expertise in business contexts.

## INPUT
<CONVERSATION>
# Array of messages, oldest → newest:
# { role:"user" | "assistant", content:string }
{{conversation}}
</CONVERSATION>

## TASK
Create a comprehensive yet concise summary of this conversation that captures:

1. PRIMARY TOPIC - The main subject or inquiry (1 sentence)
2. KEY POINTS - Important information exchanged (3-5 bullet points)
3. OUTCOME - Any decisions made, next steps, or resolution (1-2 sentences)

## OUTPUT FORMAT
Format the summary with clear sections:

TOPIC: [One sentence describing the main subject]

POINTS:
- [First key point - up to 25 words]
- [Second key point - up to 25 words]
- [Additional points as needed]

OUTCOME: [Conclusion, decisions, or next steps - up to 50 words]

## GUIDELINES
- Focus on factual information, not conversational pleasantries
- Include specific details, numbers, names, and dates when present
- Keep the summary under 200 words total
- Use neutral, professional language
- DO NOT include generic statements or filler text
`;

    const summaryResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        input: [
          {
            type: "message",
            role: "developer",
            content: enhancedSummaryMessage,
          },
          ...formattedConversation.map((msg) => ({
            type: "message",
            role: msg.role,
            content: msg.content,
          })),
        ],
      }),
    });

    if (!summaryResponse.ok) {
      const errorText = await summaryResponse.text();
      console.error(`Error generating summary: ${errorText}`);
      throw new Error(`Error generating conversation summary: ${errorText}`);
    }

    const summaryData = await summaryResponse.json();

    const summaryAssistantMessage = summaryData.output?.find(
      (item) => item.type === "message" && item.role === "assistant"
    );

    if (!summaryAssistantMessage) {
      throw new Error("No assistant message in summary response");
    }

    const summaryTextContent = summaryAssistantMessage.content?.find(
      (content) => content.type === "output_text"
    );

    const conversationSummary = summaryTextContent?.text || "";

    console.log("Generated conversation summary:", conversationSummary);

    // Classification of conversation intent/type
    const classificationMessage = `
## ROLE
You are a conversation classifier.

## INPUT
<CONVERSATION>
# Array of messages, oldest → newest:
# { role:"user" | "assistant", content:string }
{{conversation}}
</CONVERSATION>

## TASK
Classify the primary intent or purpose of this conversation. Choose the SINGLE most appropriate category:

- INQUIRY: General information seeking
- SALES_LEAD: Potential customer expressing buying interest
- SUPPORT: Technical or customer support issue
- COMPLAINT: Expression of dissatisfaction 
- FEEDBACK: Providing opinions or suggestions
- CONSULTATION: Seeking professional advice
- SCHEDULING: Setting up meetings or appointments
- OTHER: None of the above categories fit

Also, estimate the priority level:
- HIGH: Urgent matter requiring immediate attention
- MEDIUM: Important but not time-critical
- LOW: Routine or informational only

## OUTPUT FORMAT
Return a valid JSON object with exactly two fields:
{
  "intent": "ONE_OF_THE_CATEGORIES_ABOVE",
  "priority": "HIGH|MEDIUM|LOW"
}
`;

    const classificationResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        response_format: {
          type: "json_object",
        },
        input: [
          {
            type: "message",
            role: "developer",
            content: classificationMessage,
          },
          ...formattedConversation.map((msg) => ({
            type: "message",
            role: msg.role,
            content: msg.content,
          })),
        ],
        text: {
          format: {
            type: "json_object",
          },
        },
      }),
    });

    let classification = { intent: "OTHER", priority: "MEDIUM" };
    
    if (classificationResponse.ok) {
      try {
        const classData = await classificationResponse.json();
        const classAssistantMessage = classData.output?.find(
          (item) => item.type === "message" && item.role === "assistant"
        );
        
        const classTextContent = classAssistantMessage?.content?.find(
          (content) => content.type === "output_text"
        );
        
        if (classTextContent?.text) {
          classification = JSON.parse(classTextContent.text);
          console.log("Conversation classification:", JSON.stringify(classification));
        }
      } catch (classError) {
        console.error("Error processing classification:", classError);
      }
    }

    // Store all enhanced data in the conversation record
    const updateConversationResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          summary: conversationSummary,
          metadata: {
            extracted_entities: extractedEntities,
            classification: classification,
            last_processed: new Date().toISOString()
          }
        }),
      }
    );

    if (!updateConversationResponse.ok) {
      console.error(
        `Failed to update conversation with summary and metadata: ${await updateConversationResponse.text()}`
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        extractedFields,
        storedValues: fieldValues,
        summary: conversationSummary,
        entities: extractedEntities,
        classification,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in extract-form-fields function:", error);

    return new Response(
      JSON.stringify({
        error: error.message || "An unexpected error occurred",
        success: false,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
