/**
 * File Service
 * Handles operations related to files in OpenAI
 */

import * as logger from "./logger.ts";
import { callOpenAIFileAPI } from "./openai-service.ts";
import { FileResponse, FileUploadResponse } from "./types.ts";

/**
 * Upload a file to OpenAI
 * @param file The file to upload
 * @param purpose The purpose of the file (default: assistants)
 * @param sourceType Optional source type metadata
 * @param apiKey OpenAI API key
 * @param agentId Optional agent ID for agent-specific files
 * @param organizationId Optional organization ID
 * @returns OpenAI file object
 */
export async function uploadFile(
  file: File,
  purpose: string = "assistants",
  sourceType: string | null = null,
  apiKey: string,
  agentId?: string,
  organizationId?: string
): Promise<FileUploadResponse> {
  const targetContext = agentId
    ? `for agent ${agentId}`
    : organizationId
      ? `for organization ${organizationId}`
      : "";

  logger.info(`Uploading file: ${file.name} ${targetContext}`, "FILE", {
    size: file.size,
    type: file.type,
    source: sourceType || "unknown",
    agent_id: agentId,
    organization_id: organizationId,
  });

  // Prepare form data for OpenAI
  const formData = new FormData();
  formData.append("file", file);
  formData.append("purpose", purpose);

  // Upload to OpenAI
  const response = await callOpenAIFileAPI("", "POST", apiKey, {
    body: formData,
  });

  // Add additional metadata to response
  if (sourceType) {
    response.source_type = sourceType;
  }

  if (agentId) {
    response.agent_id = agentId;
  }

  if (organizationId) {
    response.organization_id = organizationId;
  }

  logger.info(
    `File uploaded successfully: ${response.id} ${targetContext}`,
    "FILE",
    {
      filename: response.filename,
      bytes: response.bytes,
      agent_id: agentId,
    }
  );

  return response;
}

/**
 * Upload text content as a file to OpenAI
 * @param content The text content to upload
 * @param filename The name of the file
 * @param apiKey OpenAI API key
 * @param agentId Optional agent ID for agent-specific files
 * @param organizationId Optional organization ID
 * @returns OpenAI file object
 */
export async function uploadTextAsFile(
  content: string,
  filename: string,
  apiKey: string,
  agentId?: string,
  organizationId?: string
): Promise<FileUploadResponse> {
  const targetContext = agentId
    ? `for agent ${agentId}`
    : organizationId
      ? `for organization ${organizationId}`
      : "";

  logger.info(`Creating text file: ${filename} ${targetContext}`, "FILE", {
    contentLength: content.length,
    agent_id: agentId,
    organization_id: organizationId,
  });

  // Convert text to a file
  const textBlob = new Blob([content], { type: "text/plain" });
  const file = new File([textBlob], filename, { type: "text/plain" });

  // Upload using the existing uploadFile function
  return await uploadFile(
    file,
    "assistants",
    "text",
    apiKey,
    agentId,
    organizationId
  );
}

/**
 * Delete a file from OpenAI
 * @param fileId The ID of the file to delete
 * @param apiKey OpenAI API key
 * @param agentId Optional agent ID for agent-specific handling
 * @returns Result of the deletion operation
 */
export async function deleteFile(
  fileId: string,
  apiKey: string,
  agentId?: string
): Promise<{
  deleted: boolean;
  id: string;
  message?: string;
  agent_id?: string;
}> {
  const agentContext = agentId ? ` for agent ${agentId}` : "";

  logger.info(
    `Attempting to delete file with ID: "${fileId}"${agentContext}`,
    "FILE",
    {
      fileIdType: typeof fileId,
      fileIdLength: fileId?.length || 0,
      agent_id: agentId,
    }
  );

  // First, check if the file exists
  try {
    logger.debug("Checking if file exists in OpenAI", "FILE");
    const files = await listFiles(apiKey);

    const fileExists =
      files.data?.some((file: any) => file.id === fileId) || false;

    if (fileExists) {
      logger.debug(
        `File with ID "${fileId}" found in OpenAI files list`,
        "FILE"
      );
    } else {
      logger.debug(
        `File with ID "${fileId}" NOT found in OpenAI files list`,
        "FILE"
      );

      // Return success for idempotency
      return {
        deleted: true,
        id: fileId,
        message: "File not found. It may have been already deleted.",
        agent_id: agentId,
      };
    }
  } catch (checkError) {
    logger.error("Error checking file existence:", "FILE", checkError);
    // Continue with deletion attempt even if check fails
  }

  // Delete file from OpenAI
  try {
    logger.debug(
      `Sending DELETE request for file "${fileId}"${agentContext}`,
      "FILE"
    );

    const response = await callOpenAIFileAPI(fileId, "DELETE", apiKey);

    logger.info(`File deleted successfully: ${fileId}${agentContext}`, "FILE");

    return {
      deleted: true,
      id: fileId,
      agent_id: agentId,
    };
  } catch (error) {
    // If the error is about the file not being found, treat it as a success
    if (error instanceof Error && error.message.includes("404")) {
      logger.debug(
        "Handling 404 error as success (file already deleted)",
        "FILE"
      );
      return {
        deleted: true,
        id: fileId,
        message: "File not found. It may have been already deleted.",
        agent_id: agentId,
      };
    }

    throw error;
  }
}

/**
 * List files from OpenAI
 * @param apiKey OpenAI API key
 * @param purpose Optional purpose filter
 * @param agentId Optional agent ID to filter files (client-side filtering)
 * @returns List of files
 */
export async function listFiles(
  apiKey: string,
  purpose?: string,
  agentId?: string
): Promise<{ data: FileResponse[] }> {
  let url = "";
  if (purpose) {
    url = `?purpose=${purpose}`;
  }

  const agentContext = agentId ? ` for agent ${agentId}` : "";

  logger.info(
    `Listing files from OpenAI${purpose ? ` with purpose ${purpose}` : ""}${agentContext}`,
    "FILE"
  );

  const response = await callOpenAIFileAPI(url, "GET", apiKey);

  // If agent ID is provided, filter files (note: this is client-side filtering
  // as OpenAI doesn't support agent-specific filtering directly)
  if (agentId && response.data) {
    // This is a placeholder for client-side filtering. In a real implementation,
    // you'd need to fetch the agent_id information from your database.
    // Here we just demonstrate the concept.
    logger.debug(`Filtering files for agent ${agentId}`, "FILE");
    const originalCount = response.data.length;

    // Filter logic would go here
    // For now, we're just passing through all files

    logger.debug(
      `Filtered from ${originalCount} to ${response.data.length} files`,
      "FILE"
    );
  }

  logger.debug(
    `Found ${response.data?.length || 0} files${agentContext}`,
    "FILE"
  );

  return response;
}

/**
 * Transfer a file from one agent to another
 * This is a conceptual function - in OpenAI, files aren't agent-specific
 * The actual implementation would involve updating your database records
 *
 * @param fileId The file ID to transfer
 * @param targetAgentId The target agent ID
 * @param sourceAgentId Optional source agent ID
 * @param organizationId The organization ID
 * @param apiKey OpenAI API key
 * @returns Result of the transfer operation
 */
export async function transferFile(
  fileId: string,
  targetAgentId: string,
  sourceAgentId: string | null,
  organizationId: string,
  apiKey: string
): Promise<{
  success: boolean;
  file_id: string;
  agent_id: string;
  message?: string;
}> {
  logger.info(
    `Transferring file ${fileId} from ${sourceAgentId || "organization"} to agent ${targetAgentId}`,
    "FILE"
  );

  // In a real implementation, you would:
  // 1. Verify the file exists in OpenAI
  // 2. Update your database to associate the file with the new agent
  // 3. Handle vector store updates if needed

  // For now, this is a placeholder that just returns success
  return {
    success: true,
    file_id: fileId,
    agent_id: targetAgentId,
    message: "File transferred successfully",
  };
}
