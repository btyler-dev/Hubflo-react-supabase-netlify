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
  // First, try to get existing vector store
  try {
    logger.info(`Checking for existing vector store: ${name}`, "VECTOR");
    const vectorStores = (await callOpenAIVectorStoreAPI(
      "",
      "GET",
      apiKey
    )) as VectorStoreListResponse;

    const existingStore = vectorStores.data?.find(
      (store: VectorStore) => store.name === name
    );

    if (existingStore) {
      logger.info(
        `Found existing vector store: ${existingStore.id} (${name})`,
        "VECTOR"
      );
      return existingStore;
    }
  } catch (fetchError) {
    logger.error("Error fetching vector stores:", "VECTOR", fetchError);
    // Continue to create a new store even if listing fails
  }

  // Create new vector store
  try {
    logger.info(`Creating new vector store: ${name}`, "VECTOR");

    const newStore = await callOpenAIVectorStoreAPI("", "POST", apiKey, {
      body: { name },
    });

    logger.info(`Created new vector store: ${newStore.id} (${name})`, "VECTOR");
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
  logger.info(
    `Attaching file ${fileId} to vector store ${vectorStoreId}`,
    "VECTOR"
  );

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

    logger.info(`File attached successfully: ${fileId}`, "VECTOR");
    return response;
  } catch (attachError) {
    logger.error(
      "Error attaching file to vector store:",
      "VECTOR",
      attachError
    );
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
  logger.info(`Listing files in vector store ${vectorStoreId}`, "VECTOR");

  try {
    const response = (await callOpenAIVectorStoreFileAPI(
      vectorStoreId,
      "",
      "GET",
      apiKey
    )) as VectorStoreFileListResponse;

    logger.debug(
      `Found ${response.data?.length || 0} files in vector store`,
      "VECTOR"
    );
    return response;
  } catch (listError) {
    logger.error("Error listing files in vector store:", "VECTOR", listError);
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
