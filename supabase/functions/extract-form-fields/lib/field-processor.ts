/**
 * Field processor for handling extracted form field values
 */

import { FormField, FieldValue } from "./types.ts";
import * as logger from "./logger.ts";
import { saveFieldValue, saveDiscoveredValue } from "./database.ts";

/**
 * Process and save extracted field values
 * @param conversationId The conversation ID
 * @param formFields Form fields configuration
 * @param extractedFields Extracted field values from OpenAI
 * @returns Array of saved field values
 */
export async function processExtractedFields(
  conversationId: string,
  formFields: FormField[],
  extractedFields: Record<string, unknown>
): Promise<FieldValue[]> {
  logger.info("Processing extracted field values", "FIELD");

  // Debug logging
  logger.debug(
    `Starting field processing for ${formFields.length} fields`,
    "FIELD"
  );

  logger.debug(
    `Extracted field keys: ${Object.keys(extractedFields).join(", ")}`,
    "FIELD"
  );

  // Check for field ID mismatches
  const formFieldIds = formFields.map((f) => f.id);
  logger.debug(`Form field IDs: ${formFieldIds.join(", ")}`, "FIELD");

  const savedValues: FieldValue[] = [];

  // Process each form field
  for (const field of formFields) {
    logger.debug(
      `Processing field: "${field.title}" (ID: ${field.id})`,
      "FIELD"
    );

    // Get extracted value using field ID
    const extractedValue = extractedFields[field.id] as string;

    logger.debug(
      `Extracted value for field ID ${field.id}: ${
        extractedValue ? `"${extractedValue}"` : "undefined/null"
      }`,
      "FIELD"
    );

    // Skip fields with no value or "Not provided"
    if (!extractedValue || extractedValue === "Not provided") {
      logger.info(
        `Skipping field "${field.title}" - no value provided`,
        "FIELD"
      );
      continue;
    }

    // Save the field value to the database
    logger.info(
      `Saving value for field: "${field.title}" (ID: ${field.id})`,
      "STORAGE"
    );

    const savedValue = await saveFieldValue(
      conversationId,
      field.id,
      extractedValue
    );

    if (savedValue) {
      logger.info(
        `Successfully saved value for field "${field.title}"`,
        "STORAGE"
      );
      savedValues.push(savedValue);
    }
  }

  logger.info(
    `Completed processing ${savedValues.length} field values`,
    "FIELD"
  );
  return savedValues;
}

/**
 * Process and save discovered values
 * @param conversationId The conversation ID
 * @param discoveredValues Discovered values from OpenAI
 * @returns Number of saved discovered values
 */
export async function processDiscoveredValues(
  conversationId: string,
  discoveredValues: Record<string, string>
): Promise<number> {
  if (!discoveredValues || Object.keys(discoveredValues).length === 0) {
    logger.info("No discovered values to process", "FIELD");
    return 0;
  }

  logger.info(
    `Processing ${Object.keys(discoveredValues).length} discovered values`,
    "FIELD"
  );

  let savedCount = 0;

  // Process each discovered value
  for (const [key, value] of Object.entries(discoveredValues)) {
    if (value && typeof value === "string" && value.trim() !== "") {
      logger.debug(`Processing discovered value: ${key} = ${value}`, "FIELD");

      const success = await saveDiscoveredValue(conversationId, key, value);

      if (success) {
        savedCount++;
      }
    }
  }

  logger.info(`Saved ${savedCount} discovered values`, "FIELD");
  return savedCount;
}
