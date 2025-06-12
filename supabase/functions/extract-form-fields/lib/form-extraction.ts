import * as logger from "./logger.ts";
import { getSystemPrompts } from "../../chat-with-agent/lib/system-prompts.ts";

const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
/**
 * Build the system prompt for form field extraction
 */
async function buildFieldExtractionPrompt(formattedConversation, formFields) {
  const systemPrompts = await getSystemPrompts();
  
  const conversationText = formattedConversation
    .map((msg) => `${msg.role.toUpperCase()}: ${msg.content}`)
    .join("\n");

  const fieldsDescription = formFields
    .map((field) => {
      let description = `- "${field.title}" (ID: ${field.id})`;
      if (field.instructions) {
        description += `: ${field.instructions}`;
      }
      if (field.answer_type) {
        description += ` (Type: ${field.answer_type})`;
      }
      if (field.options && field.options.length > 0) {
        description += ` (Options: ${field.options.join(', ')})`;
      }
      return description;
    })
    .join("\n");

  const instructions = systemPrompts.form_field_extraction_instructions || 
    `INSTRUCTIONS:
- Extract values ONLY if they are explicitly mentioned in the conversation
- For each extracted field, return an object with field_id, field_name, and value
- Use the exact field_id provided above for each field
- If a field value is not found or unclear, set value to null
- Be conservative - only extract what you're confident about
- For select fields, only use the provided options
- For arrays/lists, extract all mentioned items
- For booleans, extract only if explicitly stated`;

  return `Extract form field values from this conversation and return them as structured data.

CONVERSATION:
${conversationText}

FIELDS TO EXTRACT:
${fieldsDescription}

${instructions}

Return a JSON object with an "extracted_fields" array containing the extracted field objects.`;
}
/**
 * Generate JSON Schema for form fields dynamically
 */ function generateFormFieldsSchema(formFields) {
  return {
    type: "object",
    properties: {
      extracted_fields: {
        type: "array",
        description: "Array of extracted form field values",
        items: {
          type: "object",
          properties: {
            field_id: {
              type: "string",
              description: "Database field ID from the form fields list"
            },
            field_name: {
              type: "string",
              description: "Human readable field name/title"
            },
            value: {
              type: [
                "string",
                "null"
              ],
              description: "Extracted field value as string, null if not found or unclear"
            }
          },
          required: [
            "field_id",
            "field_name",
            "value"
          ],
          additionalProperties: false
        }
      }
    },
    required: [
      "extracted_fields"
    ],
    additionalProperties: false
  };
}
/**
 * Extract form fields using OpenAI with Structured Outputs
 */ export async function extractFormFields(messages, formFields) {
  try {
    logger.info("Starting form field extraction with Structured Outputs", "FORM_EXTRACTION");
    if (formFields.length === 0) {
      logger.info("No form fields to extract", "FORM_EXTRACTION");
      return {
        extractedFields: {},
        success: true
      };
    }
    const systemMessage = await buildFieldExtractionPrompt(messages, formFields);
    const schema = generateFormFieldsSchema(formFields);
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini-2025-04-14",
        temperature: 0.1,
        input: [
          {
            type: "message",
            role: "developer",
            content: systemMessage
          },
          ...messages.map((msg)=>({
              type: "message",
              role: msg.role,
              content: msg.content
            }))
        ],
        text: {
          format: {
            type: "json_schema",
            name: "form_field_extraction",
            description: "Extracted form field values from conversation",
            schema,
            strict: true
          }
        }
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`OpenAI API error: ${errorText}`, "FORM_EXTRACTION");
      throw new Error(`OpenAI API error: ${errorText}`);
    }
    const data = await response.json();
    logger.info("Received response from OpenAI for form extraction", "FORM_EXTRACTION");
    // Extract the structured JSON response
    const assistantMessage = data.output?.find((item)=>item.type === "message" && item.role === "assistant");
    if (!assistantMessage) {
      throw new Error("No assistant message in OpenAI response");
    }
    const textContent = assistantMessage.content?.find((content)=>content.type === "output_text");
    if (!textContent?.text) {
      throw new Error("No text content in assistant message");
    }
    let extractedData;
    try {
      extractedData = JSON.parse(textContent.text);
      // Convert the new array format back to the expected field_id: value format
      const extractedFields = {};
      if (extractedData.extracted_fields && Array.isArray(extractedData.extracted_fields)) {
        for (const fieldObj of extractedData.extracted_fields){
          if (fieldObj.field_id && fieldObj.value !== undefined) {
            extractedFields[fieldObj.field_id] = fieldObj.value;
          }
        }
        logger.info("Successfully extracted form fields", "FORM_EXTRACTION", {
          fieldsCount: extractedData.extracted_fields.length,
          extractedFieldIds: Object.keys(extractedFields)
        });
      } else {
        logger.warn("No extracted_fields array found in response", "FORM_EXTRACTION");
      }
      return {
        extractedFields,
        success: true
      };
    } catch (parseError) {
      logger.error("Failed to parse OpenAI response as JSON", "FORM_EXTRACTION", parseError);
      throw new Error("Failed to parse extraction response");
    }
  } catch (error) {
    logger.error("Form field extraction failed", "FORM_EXTRACTION", error);
    return {
      extractedFields: {},
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
}
