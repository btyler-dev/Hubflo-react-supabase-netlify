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

    // This mapping is not used anywhere in the code and can be removed

    let extractedFields = {};
    const fieldValues: Record<string, unknown>[] = [];

    if (formFields.length > 0) {
      const requiredFields = formFields
        .filter((f) => f.is_required)
        .map((f) => f.title)
        .join(", ");
      console.log(
        `extract-form-fields: Required fields: ${requiredFields || "None"}`
      );

      // Format the form fields to clearly show the ID mapping
      const formattedFieldsList = formFields.map((field, index) => {
        return `${index + 1}. Field ID: "${field.id}" - Title: "${field.title}"${field.is_required ? " (REQUIRED)" : ""}${field.field_key ? ` - Key: "${field.field_key}"` : ""}`;
      }).join("\n");

      const systemMessage =
        "## ROLE\n" +
        "You are a data-extraction assistant.\n\n" +
        "## INPUTS\n" +
        "<CONVERSATION>\n" +
        "# Array of messages, oldest → newest, each as:\n" +
        '# { role: "user" | "assistant", content: string }\n' +
        "{{conversation}}\n" +
        "</CONVERSATION>\n\n" +
        "<FIELDS>\n" +
        "# Analyze the conversation and extract values for the following form fields:\n" +
        "# CRITICAL: You MUST use the exact field ID (UUID) as the key in your response JSON, NOT the field title or field_key.\n" +
        "# For example: if field ID is '123e4567-e89b-12d3-a456-426614174000' and title is 'Name', use '123e4567-e89b-12d3-a456-426614174000' as the key.\n" +
        formattedFieldsList + "\n" +
        "</FIELDS>\n\n" +
        'The following fields are REQUIRED: {{requiredFields || "None"}}\n' +
        "If a required field is missing, note that the conversation may not have completed properly.\n\n" +
        "## ADDITIONAL EXTRACTION\n" +
        "Additionally, extract any relevant key pieces of information that weren't explicitly asked for but are important to note from the conversation. These should be returned in the 'discovered_values' field as key-value pairs.\n\n" +
        "## CONTEXT\n" +
        '\'sender_type\' values "ai" and "user" have already been mapped to roles\n' +
        '"assistant" and "user" in <CONVERSATION>; every AI message therefore\n' +
        'carries role "assistant".\n\n' +
        "## TASK\n" +
        "Return a valid JSON object with two parts:\n" +
        "1. The field values under their field IDs (the long UUID) for all the requested form fields.\n" +
        "2. A 'discovered_values' object with key-value pairs of any additional important information.\n\n" +
        "## RULES\n" +
        "1. Search every message; ignore system/developer messages not in <CONVERSATION>.\n" +
        "2. Preserve user wording—no re-formatting or summarising.\n" +
        "3. Include **every** id from <FIELDS>.\n" +
        '4. Required fields missing from the chat must still appear with "Not provided".\n' +
        "5. **Output must be valid JSON and nothing else** (no code-blocks, no prose).\n" +
        "6. You MUST use the field ID (UUID) as the key in your response, NOT the field title or field_key.\n" +
        "7. The field IDs are UUID strings - they look like: 18bc474c-8b9e-42e7-b293-2b80ebbb8767\n\n" +
        "## OUTPUT EXAMPLE\n" +
        "{\n" +
        '  "123e4567-e89b-12d3-a456-426614174000": "John Smith",\n' +
        '  "987e6543-e21b-87d9-a654-426614174999": "Not provided",\n' +
        '  "discovered_values": {\n' +
        '    "budget": "$500,000",\n' +
        '    "preferred_location": "downtown area",\n' +
        '    "timeline": "next 3 months"\n' +
        '  }\n' +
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
            model: "gpt-4.1-mini-2025-04-14",
            temperature: 0.1,
            input: [
              {
                type: "message",
                role: "developer",
                content: systemMessage.replace("{{conversation}}", JSON.stringify(formattedConversation))
                                      .replace("{{requiredFields}}", requiredFields),
              },
              ...formattedConversation.map((msg) => ({
                type: "message",
                role: msg.role,
                content: msg.content,
              })),
            ],
            text: {
              format: {
                type: "json_object"
              }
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

    // After extracting fields, process the discovered_values separately
    if (extractedFields && extractedFields.discovered_values) {
      console.log(
        `extract-form-fields: Found ${Object.keys(extractedFields.discovered_values).length} discovered values`
      );
      
      const discoveredValues = extractedFields.discovered_values;
      delete extractedFields.discovered_values; // Remove from the main object so it doesn't interfere with field processing
      
      // Store each discovered value in the new table
      for (const [key, value] of Object.entries(discoveredValues)) {
        if (value && typeof value === 'string' && value.trim() !== '') {
          console.log(`extract-form-fields: Storing discovered value: ${key} = ${value}`);
          
          try {
            const discoveredValueResponse = await fetch(
              `${supabaseUrl}/rest/v1/conversation_discovered_values`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${supabaseKey}`,
                  apikey: supabaseKey,
                  "Content-Type": "application/json",
                  Prefer: "return=representation",
                },
                body: JSON.stringify({
                  conversation_id: conversationId,
                  key_name: key,
                  value: value,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                }),
              }
            );
            
            if (!discoveredValueResponse.ok) {
              const errorText = await discoveredValueResponse.text();
              console.error(
                `Failed to store discovered value "${key}": ${errorText}`
              );
            } else {
              console.log(`Successfully stored discovered value: ${key}`);
            }
          } catch (error) {
            console.error(`Error storing discovered value "${key}":`, error);
          }
        }
      }
    }

    const summarySystemMessage = `
## ROLE
You are a conversation summarizer.

## INPUT
<CONVERSATION>
# Array of messages, oldest → newest:
# { role:"user" | "assistant", content:string }
{{conversation}}
</CONVERSATION>

## TASK
Create a factual summary that captures the KEY CONTENT of the conversation.
DO NOT use generic phrases like "feel free to reach out" or "have a great day".
Instead, focus specifically on:

1. The user's primary question or request
2. Important information discovered or provided
3. Specific facts, data points, or entities mentioned
4. Any conclusions or decisions made

## OUTPUT FORMAT
- Create 3-5 bullet points
- Start each with "– " (en-dash + space)  
- Keep each bullet ≤ 30 words; total summary ≤ 120 words
- FOCUS ON CONTENT, NOT PLEASANTRIES
- Include specific names, facts, or topics discussed
- DO NOT include generic closing statements

## EXAMPLES
INCORRECT: "If anything else comes up, feel free to reach out. Have a great day!"
CORRECT: "– User inquired about top real estate agents in South Africa 2024
– Identified RE/MAX Southern Africa as Best Luxury Real Estate Agency
– Provided information on Century 21 agents including Lalian Fourie"

## CONTEXT
Database 'sender_type' values "ai" and "user" have been mapped to roles
"assistant" and "user"; every AI message therefore carries role "assistant".
`;

    console.log("extract-form-fields: Generating conversation summary...");

    const summaryResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini-2025-04-14",
        temperature: 0.1,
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
    console.log(
      "[SUMMARY-DEBUG] Raw summary from OpenAI:",
      conversationSummary
    );
    console.log("[SUMMARY-DEBUG] Summary length:", conversationSummary.length);
    console.log(
      "[SUMMARY-DEBUG] First 50 characters:",
      conversationSummary.substring(0, 50)
    );

    // Check if summary looks like it contains bullets as required
    const hasBullets = conversationSummary.includes("– ");
    console.log("[SUMMARY-DEBUG] Contains bullet points:", hasBullets);

    if (!hasBullets) {
      console.error(
        "[SUMMARY-DEBUG] WARNING: Summary does not contain bullet points as required in the prompt"
      );
    }

    const updateSummaryResponse = await fetch(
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
        }),
      }
    );

    console.log(
      "[SUMMARY-SAVE-DEBUG] Summary update request sent with payload:",
      JSON.stringify({
        summary:
          conversationSummary.substring(0, 100) +
          (conversationSummary.length > 100 ? "..." : ""),
      })
    );
    console.log(
      "[SUMMARY-SAVE-DEBUG] Response status:",
      updateSummaryResponse.status
    );

    if (!updateSummaryResponse.ok) {
      const summaryErrorText = await updateSummaryResponse.text();
      console.error(
        `[SUMMARY-SAVE-DEBUG] ERROR: Failed to store conversation summary. Status: ${updateSummaryResponse.status}, Response: ${summaryErrorText}`
      );
    } else {
      try {
        const updateResponse = await updateSummaryResponse.json();
        console.log(
          "[SUMMARY-SAVE-DEBUG] Update response:",
          JSON.stringify(updateResponse)
        );
      } catch (e) {
        console.log(
          "[SUMMARY-SAVE-DEBUG] Could not parse JSON response, but update was successful"
        );
      }
      console.log(
        "[SUMMARY-SAVE-DEBUG] SUCCESS: Conversation summary saved successfully"
      );

      // Add a verification check to confirm the summary was saved correctly
      try {
        console.log(
          "[SUMMARY-VERIFY] Performing verification check to confirm summary was saved correctly"
        );

        const verifyResponse = await fetch(
          `${supabaseUrl}/rest/v1/conversations?id=eq.${conversationId}&select=id,summary`,
          {
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
            },
          }
        );

        if (verifyResponse.ok) {
          const verifyData = await verifyResponse.json();
          if (verifyData && verifyData.length > 0) {
            const savedSummary = verifyData[0].summary;
            console.log(
              "[SUMMARY-VERIFY] Retrieved saved summary:",
              savedSummary
            );

            if (savedSummary === conversationSummary) {
              console.log(
                "[SUMMARY-VERIFY] SUCCESS: Summary verification passed - saved correctly"
              );
            } else {
              console.error(
                "[SUMMARY-VERIFY] ERROR: Summary verification failed!"
              );
              console.error(
                "[SUMMARY-VERIFY] Original summary:",
                conversationSummary
              );
              console.error("[SUMMARY-VERIFY] Saved summary:", savedSummary);
            }
          } else {
            console.error(
              "[SUMMARY-VERIFY] ERROR: Could not retrieve conversation data for verification"
            );
          }
        } else {
          console.error(
            "[SUMMARY-VERIFY] ERROR: Failed to retrieve conversation for verification"
          );
        }
      } catch (verifyError) {
        console.error(
          "[SUMMARY-VERIFY] EXCEPTION during verification:",
          verifyError
        );
      }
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
        discoveredValues: extractedFields.discovered_values || {},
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
