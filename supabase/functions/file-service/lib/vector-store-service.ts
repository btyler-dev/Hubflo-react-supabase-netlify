/**
 * Vector Store Service
 * Handles operations related to vector stores in OpenAI
 * Following the official OpenAI File-Based Vector Store workflow
 */

import * as logger from "./logger.ts";
import {
  callOpenAIVectorStoreAPI,
  callOpenAIVectorStoreFileAPI,
} from "./openai-service.ts";
import {
  VectorStoreResponse,
  VectorStoreFileAttachmentResponse,
} from "./types.ts";

interface VectorStore {
  id: string;
  name: string;
  object: string;
  created_at: number;
  status: string;
  usage_bytes: number;
  file_counts: {
    in_progress: number;
    completed: number;
    failed: number;
    cancelled: number;
    total: number;
  };
}

interface VectorStoreListResponse {
  object: string;
  data: VectorStore[];
  has_more: boolean;
}

interface VectorStoreFileListResponse {
  object: string;
  data: VectorStoreFileAttachmentResponse[];
  has_more: boolean;
}

interface FileBatchResponse {
  id: string;
  object: string;
  vector_store_id: string;
  created_at: number;
  status: string;
  file_counts: {
    in_progress: number;
    completed: number;
    failed: number;
    cancelled: number;
    total: number;
  };
}

/**
 * Get or create a vector store
 * @param name The name of the vector store
 * @param apiKey OpenAI API key
 * @returns Vector store object
 */
export async function getOrCreateVectorStore(
  name: string,
  apiKey: string
): Promise<VectorStoreResponse> {
  const operationStartTime = Date.now();

  // Skip listing existing vector stores due to API limitations/permissions
  // Instead, try to create and handle duplicate name errors gracefully
  logger.info(`🆕 Creating vector store: ${name}`, "VECTOR");

  try {
    const createStartTime = Date.now();

    const newStore = await callOpenAIVectorStoreAPI("", "POST", apiKey, {
      body: { name },
    });

    logger.logTiming("Vector store creation", createStartTime);
    logger.logTiming("Complete vector store operation", operationStartTime);

    logger.success(`Vector store created successfully`, "VECTOR", {
      vectorStoreId: newStore.id,
      name: newStore.name,
      status: newStore.status,
      file_counts: newStore.file_counts,
    });

    return newStore;
  } catch (createError) {
    logger.error("Error creating vector store:", "VECTOR", createError);

    // If the error is about duplicate name, we could try with a unique suffix
    // For now, just re-throw the error
    throw createError;
  }
}

/**
 * Create vector store with files in one shot (Step 4 from guide)
 * @param name The name of the vector store
 * @param fileIds Array of file IDs to include
 * @param apiKey OpenAI API key
 * @returns Vector store object
 */
export async function createVectorStoreWithFiles(
  name: string,
  fileIds: string[],
  apiKey: string
): Promise<VectorStoreResponse> {
  const operationStartTime = Date.now();

  logger.info(`🆕 Creating vector store with files: ${name}`, "VECTOR", {
    fileCount: fileIds.length,
    fileIds,
  });

  try {
    const newStore = await callOpenAIVectorStoreAPI("", "POST", apiKey, {
      body: {
        name,
        file_ids: fileIds,
      },
    });

    logger.logTiming("Vector store creation with files", operationStartTime);

    logger.success(`Created vector store with files successfully`, "VECTOR", {
      vectorStoreId: newStore.id,
      name: newStore.name,
      status: newStore.status,
      file_counts: newStore.file_counts,
    });

    return newStore;
  } catch (createError) {
    logger.error(
      "Error creating vector store with files:",
      "VECTOR",
      createError
    );
    throw createError;
  }
}

/**
 * Attach files to vector store using file_batches (Step 3 from guide)
 * @param vectorStoreId The ID of the vector store
 * @param fileIds Array of file IDs to attach
 * @param apiKey OpenAI API key
 * @returns Result of the batch attachment operation
 */
export async function attachFilesToVectorStore(
  vectorStoreId: string,
  fileIds: string[],
  apiKey: string
): Promise<FileBatchResponse> {
  const attachStartTime = Date.now();

  logger.info(`🔗 Attaching files to vector store via batch`, "VECTOR", {
    vectorStoreId,
    fileCount: fileIds.length,
    fileIds,
    operation: "attach_file_batch",
  });

  try {
    const response = await callOpenAIVectorStoreAPI(
      `/${vectorStoreId}/file_batches`,
      "POST",
      apiKey,
      {
        body: { file_ids: fileIds },
      }
    );

    logger.logTiming("File batch attachment to vector store", attachStartTime);
    logger.success(
      `File batch attached to vector store successfully`,
      "VECTOR",
      {
        vectorStoreId,
        batchId: response.id,
        status: response.status,
        file_counts: response.file_counts,
        created_at: new Date(response.created_at * 1000).toISOString(),
      }
    );

    return response;
  } catch (attachError) {
    logger.logTiming("Failed file batch attachment", attachStartTime);
    logger.error("❌ Error attaching file batch to vector store:", "VECTOR", {
      vectorStoreId,
      fileIds,
      error: attachError,
    });
    throw attachError;
  }
}

/**
 * Poll file batch status until completion (Step 3 polling from guide)
 * @param vectorStoreId The ID of the vector store
 * @param batchId The ID of the file batch
 * @param apiKey OpenAI API key
 * @param maxAttempts Maximum number of polling attempts
 * @param delayMs Delay between polling attempts in milliseconds
 * @returns Final batch status
 */
export async function pollFileBatchStatus(
  vectorStoreId: string,
  batchId: string,
  apiKey: string,
  maxAttempts: number = 30,
  delayMs: number = 2000
): Promise<FileBatchResponse> {
  const pollStartTime = Date.now();
  let attempts = 0;

  logger.info(`⏳ Polling file batch status`, "VECTOR", {
    vectorStoreId,
    batchId,
    maxAttempts,
    delayMs,
  });

  while (attempts < maxAttempts) {
    attempts++;

    try {
      const response = await callOpenAIVectorStoreAPI(
        `/${vectorStoreId}/file_batches/${batchId}`,
        "GET",
        apiKey
      );

      logger.info(
        `📊 Batch status check ${attempts}/${maxAttempts}`,
        "VECTOR",
        {
          batchId,
          status: response.status,
          file_counts: response.file_counts,
        }
      );

      // Check if processing is complete
      if (response.status === "completed") {
        logger.logTiming("File batch processing completed", pollStartTime);
        logger.success(
          `File batch processing completed successfully`,
          "VECTOR",
          {
            batchId,
            attempts,
            totalTime: Date.now() - pollStartTime,
            file_counts: response.file_counts,
          }
        );
        return response;
      }

      // Check for failure states
      if (response.status === "failed" || response.status === "cancelled") {
        logger.error(`File batch processing failed`, "VECTOR", {
          batchId,
          status: response.status,
          attempts,
          file_counts: response.file_counts,
        });
        throw new Error(`File batch processing ${response.status}`);
      }

      // Still in progress, wait before next poll
      if (attempts < maxAttempts) {
        logger.info(
          `⏳ Batch still processing, waiting ${delayMs}ms...`,
          "VECTOR"
        );
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    } catch (pollError) {
      logger.error(
        `Error polling batch status (attempt ${attempts})`,
        "VECTOR",
        pollError
      );

      // If this is the last attempt, throw the error
      if (attempts >= maxAttempts) {
        throw pollError;
      }

      // Otherwise, wait and try again
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  // If we get here, we've exceeded max attempts
  logger.error(`File batch polling timeout`, "VECTOR", {
    batchId,
    maxAttempts,
    totalTime: Date.now() - pollStartTime,
  });
  throw new Error(
    `File batch processing timeout after ${maxAttempts} attempts`
  );
}

/**
 * Attach a single file to a vector store (legacy method, prefer batch method)
 * @param vectorStoreId The ID of the vector store
 * @param fileId The ID of the file to attach
 * @param apiKey OpenAI API key
 * @returns Result of the attachment operation
 */
export async function attachFileToVectorStore(
  vectorStoreId: string,
  fileId: string,
  apiKey: string
): Promise<VectorStoreFileAttachmentResponse> {
  logger.info(`⚠️ Using legacy single file attachment method`, "VECTOR", {
    vectorStoreId,
    fileId,
    recommendation:
      "Consider using attachFilesToVectorStore for better performance",
  });

  // Use the batch method with a single file for consistency
  const batchResponse = await attachFilesToVectorStore(
    vectorStoreId,
    [fileId],
    apiKey
  );

  // Poll until completion
  const finalBatch = await pollFileBatchStatus(
    vectorStoreId,
    batchResponse.id,
    apiKey
  );

  // Return a compatible response format
  return {
    id: finalBatch.id,
    object: "vector_store.file",
    vector_store_id: vectorStoreId,
    file_id: fileId,
    created_at: finalBatch.created_at,
    status: finalBatch.status === "completed" ? "completed" : "failed",
    usage_bytes: 0, // Not available in batch response
    last_error:
      finalBatch.status === "failed"
        ? { message: "Batch processing failed" }
        : null,
  };
}

/**
 * List all files in a vector store
 * @param vectorStoreId The ID of the vector store
 * @param apiKey OpenAI API key
 * @returns List of files in the vector store
 */
export async function listFilesInVectorStore(
  vectorStoreId: string,
  apiKey: string
): Promise<VectorStoreFileListResponse> {
  const listStartTime = Date.now();

  logger.info(`📋 Listing files in vector store: ${vectorStoreId}`, "VECTOR");

  try {
    const response = (await callOpenAIVectorStoreFileAPI(
      vectorStoreId,
      "",
      "GET",
      apiKey
    )) as VectorStoreFileListResponse;

    logger.logTiming("Vector store file listing", listStartTime);
    logger.success(`Files listed successfully from vector store`, "VECTOR", {
      vectorStoreId,
      fileCount: response.data?.length || 0,
      hasMore: response.has_more,
      files:
        response.data?.map((file) => ({
          id: file.id,
          object: file.object,
          file_id: file.file_id,
          created_at: new Date(file.created_at * 1000).toISOString(),
        })) || [],
    });

    return response;
  } catch (listError) {
    logger.logTiming("Failed vector store file listing", listStartTime);
    logger.error("❌ Error listing files in vector store:", "VECTOR", {
      vectorStoreId,
      error: listError,
    });
    throw listError;
  }
}

/**
 * Create or get a vector store for a specific agent
 * @param agentId The ID of the agent
 * @param organizationId The ID of the organization
 * @param apiKey OpenAI API key
 * @returns Vector store object
 */
export async function getOrCreateAgentVectorStore(
  agentId: string,
  organizationId: string,
  apiKey: string
): Promise<VectorStoreResponse> {
  // Vector store naming convention for agent-specific stores
  const vectorStoreName = `agent-files-${agentId}`;

  logger.info(
    `Getting/creating agent-specific vector store for agent ${agentId}`,
    "VECTOR"
  );

  // Use the existing function to get or create the vector store
  return await getOrCreateVectorStore(vectorStoreName, apiKey);
}

/**
 * Get or create organization-level vector store
 * @param organizationId The ID of the organization
 * @param apiKey OpenAI API key
 * @returns Vector store object
 */
export async function getOrCreateOrganizationVectorStore(
  organizationId: string,
  apiKey: string
): Promise<VectorStoreResponse> {
  // Vector store naming convention for organization-level stores
  const vectorStoreName = `org-files-${organizationId}`;

  logger.info(
    `Getting/creating organization-level vector store for org ${organizationId}`,
    "VECTOR"
  );

  return await getOrCreateVectorStore(vectorStoreName, apiKey);
}

/**
 * Helper method to determine the appropriate vector store based on organization and optional agent
 * @param organizationId The ID of the organization
 * @param agentId Optional agent ID
 * @param apiKey OpenAI API key
 * @returns Vector store object
 */
export async function getAppropriateVectorStore(
  organizationId: string,
  agentId: string | null,
  apiKey: string
): Promise<VectorStoreResponse> {
  if (agentId) {
    logger.info(
      `Using agent-specific vector store for agent ${agentId}`,
      "VECTOR"
    );
    return await getOrCreateAgentVectorStore(agentId, organizationId, apiKey);
  } else {
    logger.info(
      `Using organization-level vector store for org ${organizationId}`,
      "VECTOR"
    );
    return await getOrCreateOrganizationVectorStore(organizationId, apiKey);
  }
}
