import * as logger from "./logger.ts";
import { FormattedMessage, FormField, ExtractionResult } from "./types.ts";

const openAIApiKey = Deno.env.get("OPENAI_API_KEY");

/**
 * Build the system prompt for form field extraction
 */
function buildFieldExtractionPrompt(
  formattedConversation: FormattedMessage[],
  formFields: FormField[]
): string {
  const conversationText = formattedConversation
    .map((msg) => `${msg.role.toUpperCase()}: ${msg.content}`)
    .join("\n");

  const fieldsDescription = formFields
    .map((field) => {
      let description = `"${field.title}": `;
      if (field.description) {
        description += field.description;
      }
      if (field.answer_type) {
        description += ` (Expected type: ${field.answer_type})`;
      }
      return description;
    })
    .join("\n");

  return `Extract the following form field values from this conversation:

CONVERSATION:
${conversationText}

FIELDS TO EXTRACT:
${fieldsDescription}

INSTRUCTIONS:
- Extract values ONLY if they are explicitly mentioned in the conversation
- If a field value is not found or unclear, return null for that field
- Return values in the exact format requested
- Be conservative - only extract what you're confident about
- For arrays/lists, extract all mentioned items
- For booleans, extract only if explicitly stated

Return a JSON object with the extracted field values.`;
}

/**
 * Generate JSON Schema for form fields dynamically
 */
function generateFormFieldsSchema(formFields: FormField[]): any {
  const properties: Record<string, any> = {};
  const required: string[] = [];

  for (const field of formFields) {
    let fieldSchema: any;

    // Convert field answer_type to JSON Schema type - all fields can be null
    switch (field.answer_type) {
      case "text":
      case "textarea":
      case "email": 
      case "phone":
        fieldSchema = { 
          type: ["string", "null"],
          description: field.description || `Extracted ${field.title} value`
        };
        break;
      case "number":
        fieldSchema = {
          type: ["number", "null"],
          description: field.description || `Extracted ${field.title} value`
        };
        break;
      case "boolean":
        fieldSchema = {
          type: ["boolean", "null"],
          description: field.description || `Extracted ${field.title} value`
        };
        break;
      case "select":
        if (field.options && field.options.length > 0) {
          fieldSchema = {
            type: ["string", "null"],
            enum: [...field.options, null],
            description: field.description || `Extracted ${field.title} value`
          };
        } else {
          fieldSchema = {
            type: ["string", "null"],
            description: field.description || `Extracted ${field.title} value`
          };
        }
        break;
      case "multiselect":
        fieldSchema = {
          type: ["array", "null"],
          items: field.options && field.options.length > 0 
            ? { type: "string", enum: field.options }
            : { type: "string" },
          description: field.description || `Extracted ${field.title} values`
        };
        break;
      default:
        fieldSchema = {
          type: ["string", "null"],
          description: field.description || `Extracted ${field.title} value`
        };
    }

    // Use field.id as the property key
    properties[field.id] = fieldSchema;
    // Make all fields required in schema but they can return null values in the prompt instructions
    required.push(field.id);
  }

  return {
    type: "object",
    properties,
    required,
    additionalProperties: false
  };
}

/**
 * Extract form fields using OpenAI with Structured Outputs
 */
export async function extractFormFields(
  messages: FormattedMessage[],
  formFields: FormField[]
): Promise<ExtractionResult> {
  try {
    logger.info("Starting form field extraction with Structured Outputs", "FORM_EXTRACTION");

    if (formFields.length === 0) {
      logger.info("No form fields to extract", "FORM_EXTRACTION");
      return {
        extractedFields: {},
        success: true
      };
    }

    const systemMessage = buildFieldExtractionPrompt(messages, formFields);
    const schema = generateFormFieldsSchema(formFields);

    const response = await fetch("https://api.openai.com/v1/responses", {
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
            content: systemMessage,
          },
          ...messages.map((msg) => ({
            type: "message",
            role: msg.role,
            content: msg.content,
          })),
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
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`OpenAI API error: ${errorText}`, "FORM_EXTRACTION");
      throw new Error(`OpenAI API error: ${errorText}`);
    }

    const data = await response.json();
    logger.info("Received response from OpenAI for form extraction", "FORM_EXTRACTION");

    // Extract the structured JSON response
    const assistantMessage = data.output?.find(
      (item: any) => item.type === "message" && item.role === "assistant"
    );

    if (!assistantMessage) {
      throw new Error("No assistant message in OpenAI response");
    }

    const textContent = assistantMessage.content?.find(
      (content: any) => content.type === "output_text"
    );

    if (!textContent?.text) {
      throw new Error("No text content in assistant message");
    }

    let extractedFields = {};
    try {
      extractedFields = JSON.parse(textContent.text);
      logger.info("Successfully extracted form fields", "FORM_EXTRACTION", {
        fieldsCount: Object.keys(extractedFields).length
      });
    } catch (parseError) {
      logger.error("Failed to parse OpenAI response as JSON", "FORM_EXTRACTION", parseError);
      throw new Error("Failed to parse extraction response");
    }

    return {
      extractedFields,
      success: true
    };

  } catch (error) {
    logger.error("Form field extraction failed", "FORM_EXTRACTION", error);
    return {
      extractedFields: {},
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }
} 