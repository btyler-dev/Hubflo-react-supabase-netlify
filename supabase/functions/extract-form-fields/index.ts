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

    const { conversationId, agentId } = await req.json();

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

    const formattedFields = formFields.map((field) => {
      return {
        field_id: field.id,
        title: field.title,
        is_required: field.is_required,
      };
    });

    let extractedFields = {};
    let fieldValues = [];

    if (formFields.length > 0) {
      const requiredFields = formFields
        .filter((f) => f.is_required)
        .map((f) => f.title)
        .join(", ");
      console.log(
        `extract-form-fields: Required fields: ${requiredFields || "None"}`
      );

      const systemMessage = `
You are a form field extraction assistant. Your task is to extract specific information from a conversation between a user and an AI assistant.

Please analyze the conversation and extract values for the following form fields:
${formFields
  .map(
    (field) =>
      `- ${field.title}${field.is_required ? " (Required)" : ""}: ${field.id}`
  )
  .join("\n")}

For each field, provide the exact value found in the conversation, or "Not provided" if the information wasn't given.
Return your response in JSON format with field ID as properties.

The following fields are REQUIRED: ${requiredFields || "None"}
If any required fields are missing, note that the conversation may not have completed properly.

IMPORTANT: The conversation messages use 'sender_type' from the database with values "ai" or "user", 
which have been mapped to "assistant" and "user" roles for your processing. Messages from the AI agent 
all appear as "assistant" in this conversation.

IMPORTANT: The JSON response should use the field ID (not title) as the key for each extracted value. For example:
{
  "field-id-1": "extracted value 1",
  "field-id-2": "extracted value 2"
}
      `;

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

      // Additional debugging to track if we're entering the field processing loop
      console.log(
        `[DEBUG-CRITICAL] Starting field processing loop with ${formFields.length} fields`
      );
      console.log(
        `[DEBUG-CRITICAL] Extracted field keys: ${Object.keys(
          extractedFields
        ).join(", ")}`
      );

      // Check if there's a field key mismatch between form fields and extracted fields
      const formFieldIds = formFields.map((f) => f.id);
      console.log(
        `[DEBUG-CRITICAL] Form field IDs: ${formFieldIds.join(", ")}`
      );

      let loopCounter = 0;
      for (const field of formFields) {
        loopCounter++;
        console.log(
          `[DEBUG-CRITICAL] Processing field ${loopCounter}/${formFields.length}: Title: "${field.title}" (ID: ${field.id})`
        );

        // Use field.id directly instead of field_key
        const extractedValue = extractedFields[field.id];

        console.log(
          `[DEBUG-CRITICAL] Extracted value for field ID ${field.id}: ${
            extractedValue ? `"${extractedValue}"` : "undefined/null"
          }`
        );
        console.log(
          `[DEBUG-CRITICAL] Will ${
            extractedValue && extractedValue !== "Not provided"
              ? "PROCESS"
              : "SKIP"
          } this field`
        );

        if (extractedValue && extractedValue !== "Not provided") {
          console.log(
            `[FIELD-SAVE-DEBUG] Preparing to save field: "${
              field.title
            }" (ID: ${field.id}) with value: "${extractedValue.substring(
              0,
              50
            )}${
              extractedValue.length > 50 ? "..." : ""
            }" for conversation: ${conversationId}`
          );

          try {
            console.log(
              `[FIELD-SAVE-DEBUG] Creating POST request to ${supabaseUrl}/rest/v1/conversation_field_values`
            );

            // Check if table exists by making a HEAD request
            try {
              console.log(
                `[DEBUG-CRITICAL] Verifying table exists with HEAD request`
              );
              const tableCheckResponse = await fetch(
                `${supabaseUrl}/rest/v1/conversation_field_values?limit=1`,
                {
                  method: "HEAD",
                  headers: {
                    Authorization: `Bearer ${supabaseKey}`,
                    apikey: supabaseKey,
                  },
                }
              );

              console.log(
                `[DEBUG-CRITICAL] Table check response status: ${tableCheckResponse.status}`
              );

              if (!tableCheckResponse.ok) {
                console.error(
                  `[DEBUG-CRITICAL] *** TABLE CHECK FAILED! Table 'conversation_field_values' may not exist! ***`
                );
              } else {
                console.log(
                  `[DEBUG-CRITICAL] Table check successful, table exists`
                );
              }
            } catch (tableCheckError) {
              console.error(
                `[DEBUG-CRITICAL] Error checking if table exists:`,
                tableCheckError
              );
            }

            const requestBody = {
              conversation_id: conversationId,
              field_id: field.id,
              value: extractedValue,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

            console.log(
              `[FIELD-SAVE-DEBUG] Request body: ${JSON.stringify(requestBody)}`
            );

            console.log(
              `[DEBUG-CRITICAL] *** ATTEMPTING DATABASE INSERT NOW ***`
            );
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

            console.log(
              `[FIELD-SAVE-DEBUG] Response status: ${fieldValueResponse.status}`
            );

            if (!fieldValueResponse.ok) {
              const errorText = await fieldValueResponse.text();
              console.error(
                `[FIELD-SAVE-DEBUG] ERROR: Failed to store field value for "${field.title}" (ID: ${field.id}). Status: ${fieldValueResponse.status}, Response: ${errorText}`
              );

              // Try to parse the error response if it's JSON
              try {
                const errorJson = JSON.parse(errorText);
                console.error(
                  `[FIELD-SAVE-DEBUG] Parsed error details: ${JSON.stringify(
                    errorJson
                  )}`
                );
              } catch (parseErr) {
                // Not JSON, continue with the text response
              }
            } else {
              const fieldValueData = await fieldValueResponse.json();
              console.log(
                `[FIELD-SAVE-DEBUG] SUCCESS: Value saved for field "${
                  field.title
                }" (ID: ${field.id}). Response: ${JSON.stringify(
                  fieldValueData
                )}`
              );
              console.log(`[DEBUG-CRITICAL] *** INSERT SUCCESSFUL! ***`);
              fieldValues.push(fieldValueData[0]);
            }
          } catch (saveError) {
            console.error(
              `[FIELD-SAVE-DEBUG] EXCEPTION during save operation for field "${field.title}" (ID: ${field.id}):`,
              saveError
            );
            console.error(
              `[FIELD-SAVE-DEBUG] Error stack: ${
                saveError.stack || "No stack trace available"
              }`
            );
          }
        } else {
          console.log(
            `[FIELD-SAVE-DEBUG] Skipping field "${field.title}" (ID: ${
              field.id
            }) - value is "${extractedValue || "undefined"}"`
          );
        }
      }
      console.log(
        `[DEBUG-CRITICAL] Field processing loop COMPLETED. Values saved: ${fieldValues.length}`
      );
    }

    const summarySystemMessage = `
You are a conversation summarizer. Your task is to create a concise summary of the following conversation between a user and an AI assistant.

Provide a summary with bullet points focusing primarily on:
1. The main user requests/questions
2. Key information the user provided
3. Important decisions made during the conversation
4. Action items or next steps agreed upon

Make the summary brief but comprehensive, capturing the essence of the conversation in 3-5 bullet points.

IMPORTANT: The conversation messages use 'sender_type' from the database with values "ai" or "user", 
which have been mapped to "assistant" and "user" roles for your processing. Messages from the AI agent 
all appear as "assistant" in this conversation.
`;

    console.log("extract-form-fields: Generating conversation summary...");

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
            content: summarySystemMessage,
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

    const updateSummaryResponse = await fetch(
      `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          summary: conversationSummary,
        }),
      }
    );

    if (!updateSummaryResponse.ok) {
      const summaryErrorText = await updateSummaryResponse.text();
      console.error(
        `[SUMMARY-SAVE-DEBUG] ERROR: Failed to store conversation summary. Status: ${updateSummaryResponse.status}, Response: ${summaryErrorText}`
      );
    } else {
      console.log(
        "[SUMMARY-SAVE-DEBUG] SUCCESS: Conversation summary saved successfully"
      );
    }

    // Add a comprehensive final log to show all data being returned
    console.log("[FIELD-SAVE-DEBUG] Function completed. Returning data:", {
      success: true,
      extractedFieldsCount: Object.keys(extractedFields).length,
      storedValuesCount: fieldValues.length,
      summaryLength: conversationSummary?.length || 0,
    });

    return new Response(
      JSON.stringify({
        success: true,
        extractedFields: extractedFields,
        storedValues: fieldValues,
        summary: conversationSummary,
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
