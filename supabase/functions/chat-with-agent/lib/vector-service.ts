/**
 * Vector service for handling RAG functionality
 */
import * as logger from "./logger.ts";

/**
 * Fetch the vector store ID for an organization (legacy function for backward compatibility)
 */
export async function fetchVectorStoreId(
  organizationId: string
): Promise<string | null> {
  return await fetchOrganizationVectorStore(organizationId);
}

/**
 * Fetch the organization-level vector store ID
 */
export async function fetchOrganizationVectorStore(
  organizationId: string
): Promise<string | null> {
  if (!organizationId) {
    logger.debug("No organization ID provided for vector store lookup", "RAG");
    return null;
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    logger.error("Missing Supabase credentials for vector store fetch", "RAG");
    return null;
  }

  try {
    // Query vector_store_mappings table for organization-level vector store (agent_id is null)
    const vectorStoreResponse = await fetch(
      `${supabaseUrl}/rest/v1/vector_store_mappings?organization_id=eq.${organizationId}&agent_id=is.null&select=vector_store_id`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!vectorStoreResponse.ok) {
      logger.error(
        `Failed to fetch organization vector store ID: ${await vectorStoreResponse.text()}`,
        "RAG"
      );
      return null;
    }

    const vectorStoreData = await vectorStoreResponse.json();

    if (vectorStoreData && vectorStoreData.length > 0) {
      const vectorStoreId = vectorStoreData[0].vector_store_id;
      logger.info(
        `Found organization vector store ID: ${vectorStoreId}`,
        "RAG"
      );
      return vectorStoreId;
    } else {
      logger.debug(
        `No organization vector store found for organization ${organizationId}`,
        "RAG"
      );
      return null;
    }
  } catch (error) {
    logger.error("Error fetching organization vector store ID:", "RAG", error);
    return null;
  }
}

/**
 * Fetch the agent-specific vector store ID
 */
export async function fetchAgentVectorStore(
  agentId: string,
  organizationId: string
): Promise<string | null> {
  if (!agentId || !organizationId) {
    logger.debug(
      "Missing agent ID or organization ID for agent vector store lookup",
      "RAG"
    );
    return null;
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    logger.error(
      "Missing Supabase credentials for agent vector store fetch",
      "RAG"
    );
    return null;
  }

  try {
    // Query vector_store_mappings table for agent-specific vector store
    const vectorStoreResponse = await fetch(
      `${supabaseUrl}/rest/v1/vector_store_mappings?organization_id=eq.${organizationId}&agent_id=eq.${agentId}&select=vector_store_id`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!vectorStoreResponse.ok) {
      logger.error(
        `Failed to fetch agent vector store ID: ${await vectorStoreResponse.text()}`,
        "RAG"
      );
      return null;
    }

    const vectorStoreData = await vectorStoreResponse.json();

    if (vectorStoreData && vectorStoreData.length > 0) {
      const vectorStoreId = vectorStoreData[0].vector_store_id;
      logger.info(
        `Found agent vector store ID: ${vectorStoreId} for agent ${agentId}`,
        "RAG"
      );
      return vectorStoreId;
    } else {
      logger.debug(
        `No agent vector store found for agent ${agentId} in organization ${organizationId}`,
        "RAG"
      );
      return null;
    }
  } catch (error) {
    logger.error("Error fetching agent vector store ID:", "RAG", error);
    return null;
  }
}

/**
 * Get all available vector stores for an agent (both agent-specific and organization-level)
 */
export async function getAvailableVectorStores(
  agentId: string,
  organizationId: string
): Promise<string[]> {
  const vectorStoreIds: string[] = [];

  // First, try to get agent-specific vector store
  const agentVectorStore = await fetchAgentVectorStore(agentId, organizationId);
  if (agentVectorStore) {
    vectorStoreIds.push(agentVectorStore);
  }

  // Then, get organization-level vector store as fallback
  const orgVectorStore = await fetchOrganizationVectorStore(organizationId);
  if (orgVectorStore && !vectorStoreIds.includes(orgVectorStore)) {
    vectorStoreIds.push(orgVectorStore);
  }

  logger.info(
    `Found ${vectorStoreIds.length} vector stores for agent ${agentId}: ${vectorStoreIds.join(", ")}`,
    "RAG"
  );

  return vectorStoreIds;
}
