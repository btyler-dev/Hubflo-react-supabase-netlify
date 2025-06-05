/**
 * Form service for handling form fields operations
 */
import { FormField } from "./types.ts";
import * as logger from "./logger.ts";

/**
 * Fetch form fields for an agent from the database
 */
export async function fetchFormFields(agentId: string): Promise<FormField[]> {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      logger.error(
        "Missing Supabase credentials for form fields fetch",
        "FORM"
      );
      return [];
    }

    logger.debug(
      `Attempting to fetch form fields for agent ${agentId}`,
      "FORM"
    );

    const formFieldsResponse = await fetch(
      `${supabaseUrl}/rest/v1/form_fields?agent_id=eq.${agentId}&field_type=eq.in_conversation&order=position.asc`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!formFieldsResponse.ok) {
      logger.error(
        `Failed to fetch form fields: ${await formFieldsResponse.text()}`,
        "FORM"
      );
      return [];
    }

    const formFields = await formFieldsResponse.json();

    logger.debug(
      `Fetched ${formFields?.length || 0} form fields for agent ${agentId}`,
      "FORM"
    );

    if (formFields && formFields.length > 0) {
      const requiredFields = formFields.filter((f: FormField) => f.is_required);
      logger.debug(`Found ${requiredFields.length} required fields`, "FORM");

      if (logger.debug) {
        logger.debug(
          "Field details:",
          "FORM",
          JSON.stringify(
            formFields.map((f: FormField) => ({
              id: f.id,
              title: f.title,
              is_required: f.is_required,
            })),
            null,
            2
          )
        );
      }
    } else {
      logger.debug(`No form fields found for agent ${agentId}`, "FORM");
    }

    return formFields || [];
  } catch (err) {
    logger.error("Error fetching form fields:", "FORM", err);
    return [];
  }
}

/**
 * Build form fields instruction for the system message
 */
export function buildFormFieldsInstruction(formFields: FormField[]): string {
  if (!formFields || formFields.length === 0) {
    return "";
  }

  let instruction = "\n\n--- FORM FIELDS TO COLLECT ---\n";
  instruction +=
    "You need to collect the following information from the user during this conversation. Ask for one field at a time in a natural conversational way. Don't use the exact field titles, but work them into natural language:\n";

  formFields.forEach((field, index) => {
    instruction += `${index + 1}. ${field.title}${
      field.is_required ? " (REQUIRED)" : " (Optional)"
    }: ${field.field_key || field.id}\n`;
    if (field.instructions) {
      instruction += `   Instructions: ${field.instructions}\n`;
    }
    logger.debug(
      `Added field to AI instructions: ${field.title} (${field.field_key || field.id})`,
      "FORM"
    );
  });

  const requiredFields = formFields.filter((f) => f.is_required);
  if (requiredFields.length > 0) {
    instruction +=
      "\nIMPORTANT: You MUST collect all the REQUIRED fields before ending the conversation. Continue the conversation until you have gathered all required information, but do so in a natural conversational way. If the user tries to end the conversation before providing all required fields, politely ask for the missing information.\n";
    logger.debug("Added required fields instruction to AI", "FORM");
  }

  return instruction;
}
