/**
 * OpenAI service for the extract-form-fields edge function
 */

import { FormField, FormattedMessage, OpenAIResponse } from "./types.ts";
import * as logger from "./logger.ts";

// Get OpenAI API key
const openAIApiKey = Deno.env.get("OPENAI_API_KEY") || "";

/**
 * Build a system message for field extraction
 * @param formattedConversation Formatted conversation messages
 * @param formFields Form fields to extract
 * @returns System message string
 */
export function buildFieldExtractionPrompt(
  formattedConversation: FormattedMessage[],
  formFields: FormField[]
): string {
  // Format required fields list
  const requiredFields = formFields
    .filter((f) => f.is_required)
    .map((f) => f.title)
    .join(", ");

  // Format field list in a readable format
  const formattedFieldsList = formFields
    .map((field, index) => {
      return `${index + 1}. Field ID: "${field.id}" - Title: "${field.title}"${field.is_required ? " (REQUIRED)" : ""}${field.field_key ? ` - Key: "${field.field_key}"` : ""}`;
    })
    .join("\n");

  // Build the system message
  return (
    "## ROLE\n" +
    "You are a data-extraction assistant.\n\n" +
    "## INPUTS\n" +
    "<CONVERSATION>\n" +
    "# Array of messages, oldest → newest, each as:\n" +
    '# { role: "user" | "assistant", content: string }\n' +
    JSON.stringify(formattedConversation) +
    "\n" +
    "</CONVERSATION>\n\n" +
    "<FIELDS>\n" +
    "# Analyze the conversation and extract values for the following form fields:\n" +
    "# CRITICAL: You MUST use the exact field ID (UUID) as the key in your response JSON, NOT the field title or field_key.\n" +
    "# For example: if field ID is '123e4567-e89b-12d3-a456-426614174000' and title is 'Name', use '123e4567-e89b-12d3-a456-426614174000' as the key.\n" +
    formattedFieldsList +
    "\n" +
    "</FIELDS>\n\n" +
    `The following fields are REQUIRED: ${requiredFields || "None"}\n` +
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
    "  }\n" +
    "}"
  );
}

/**
 * Build a system message for conversation summarization
 * @returns System message string
 */
export function buildSummaryPrompt(): string {
  return `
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
}

/**
 * Extract form fields using OpenAI
 * @param messages Formatted conversation messages
 * @param formFields Form fields to extract
 * @returns Extracted fields as JSON object
 */
export async function extractFormFields(
  messages: FormattedMessage[],
  formFields: FormField[]
): Promise<Record<string, unknown>> {
  logger.info("Extracting form fields using OpenAI", "API");

  const systemMessage = buildFieldExtractionPrompt(messages, formFields);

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
          type: "json_object",
        },
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    logger.error(`OpenAI API error: ${errorText}`, "API");
    throw new Error(`OpenAI API error: ${errorText}`);
  }

  const data: OpenAIResponse = await response.json();
  logger.info("Received response from OpenAI", "API");

  const textContent = extractTextContent(data);
  let extractedFields = {};

  try {
    extractedFields = JSON.parse(textContent);
    logger.info("Successfully parsed AI response as JSON", "EXTRACTED");
  } catch (e) {
    logger.error("Failed to parse AI response as JSON:", "EXTRACTED", e);
    logger.debug("Raw AI response:", "EXTRACTED", textContent);
  }

  return extractedFields;
}

/**
 * Generate conversation summary using OpenAI
 * @param messages Formatted conversation messages
 * @returns Summary text
 */
export async function generateConversationSummary(
  messages: FormattedMessage[]
): Promise<string> {
  logger.info("Generating conversation summary using OpenAI", "API");

  const summarySystemMessage = buildSummaryPrompt();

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
          content: summarySystemMessage.replace(
            "{{conversation}}",
            JSON.stringify(messages)
          ),
        },
        ...messages.map((msg) => ({
          type: "message",
          role: msg.role,
          content: msg.content,
        })),
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    logger.error(`Error generating summary: ${errorText}`, "API");
    throw new Error(`Error generating conversation summary: ${errorText}`);
  }

  const data: OpenAIResponse = await response.json();
  const summary = extractTextContent(data);

  // Check if summary contains bullet points as required
  const hasBullets = summary.includes("– ");
  if (!hasBullets) {
    logger.error(
      "Summary does not contain bullet points as required in the prompt",
      "SUMMARY"
    );
  }

  logger.info("Generated conversation summary", "SUMMARY", summary);
  return summary;
}

/**
 * Extract text content from OpenAI response
 * @param data OpenAI response data
 * @returns Extracted text content
 */
function extractTextContent(data: OpenAIResponse): string {
  const assistantMessage = data.output?.find(
    (item) => item.type === "message" && item.role === "assistant"
  );

  if (!assistantMessage) {
    logger.error("No assistant message in OpenAI response", "API");
    throw new Error("No assistant message in OpenAI response");
  }

  const textContent = assistantMessage.content?.find(
    (content) => content.type === "output_text"
  );

  return textContent?.text || "";
}
