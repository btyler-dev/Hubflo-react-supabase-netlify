/**
 * Vector Store Service
 * Handles operations related to vector stores in OpenAI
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

  // First, try to get existing vector store
  try {
    logger.info(`🔍 Checking for existing vector store: ${name}`, "VECTOR");
    const listStartTime = Date.now();

    const vectorStores = (await callOpenAIVectorStoreAPI(
      "",
      "GET",
      apiKey
    )) as VectorStoreListResponse;

    logger.logTiming("Vector store list operation", listStartTime);

    const existingStore = vectorStores.data?.find(
      (store: VectorStore) => store.name === name
    );

    if (existingStore) {
      logger.logTiming("Get existing vector store", operationStartTime);
      logger.success(
        `Found existing vector store: ${existingStore.id}`,
        "VECTOR",
        {
          vectorStoreId: existingStore.id,
          name: existingStore.name,
          created_at: new Date(existingStore.created_at * 1000).toISOString(),
        }
      );
      return existingStore;
    }

    logger.info(`No existing vector store found with name: ${name}`, "VECTOR");
  } catch (fetchError) {
    logger.error("Error fetching vector stores:", "VECTOR", fetchError);
    // Continue to create a new store even if listing fails
  }

  // Create new vector store
  try {
    logger.info(`🆕 Creating new vector store: ${name}`, "VECTOR");
    const createStartTime = Date.now();

    const newStore = await callOpenAIVectorStoreAPI("", "POST", apiKey, {
      body: { name },
    });

    logger.logTiming("Vector store creation", createStartTime);
    logger.logTiming(
      "Complete get/create vector store operation",
      operationStartTime
    );

    logger.success(`Created new vector store successfully`, "VECTOR", {
      vectorStoreId: newStore.id,
      name: newStore.name,
      status: newStore.status,
      file_counts: newStore.file_counts,
    });

    return newStore;
  } catch (createError) {
    logger.error("Error creating vector store:", "VECTOR", createError);
    throw createError;
  }
}

/**
 * Attach a file to a vector store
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
  const attachStartTime = Date.now();

  logger.info(`🔗 Attaching file to vector store`, "VECTOR", {
    vectorStoreId,
    fileId,
    operation: "attach_file",
  });

  try {
    const response = await callOpenAIVectorStoreFileAPI(
      vectorStoreId,
      "",
      "POST",
      apiKey,
      {
        body: { file_id: fileId },
      }
    );

    logger.logTiming("File attachment to vector store", attachStartTime);
    logger.success(`File attached to vector store successfully`, "VECTOR", {
      vectorStoreId,
      fileId,
      attachmentId: response.id,
      object: response.object,
      created_at: new Date(response.created_at * 1000).toISOString(),
    });

    return response;
  } catch (attachError) {
    logger.logTiming("Failed file attachment", attachStartTime);
    logger.error("❌ Error attaching file to vector store:", "VECTOR", {
      vectorStoreId,
      fileId,
      error: attachError,
    });
    throw attachError;
  }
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
