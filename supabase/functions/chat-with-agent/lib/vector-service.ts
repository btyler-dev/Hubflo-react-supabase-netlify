/**
 * Vector service for handling RAG functionality
 */
import * as logger from "./logger.ts";

/**
 * Fetch the vector store ID for an organization
 */
export async function fetchVectorStoreId(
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
    // Query vector_store_mappings table to get the vector store ID
    const vectorStoreResponse = await fetch(
      `${supabaseUrl}/rest/v1/vector_store_mappings?organization_id=eq.${organizationId}&select=vector_store_id`,
      {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
        },
      }
    );

    if (!vectorStoreResponse.ok) {
      logger.error(
        `Failed to fetch vector store ID: ${await vectorStoreResponse.text()}`,
        "RAG"
      );
      return null;
    }

    const vectorStoreData = await vectorStoreResponse.json();

    if (vectorStoreData && vectorStoreData.length > 0) {
      const vectorStoreId = vectorStoreData[0].vector_store_id;
      logger.info(`Found vector store ID: ${vectorStoreId}`, "RAG");
      return vectorStoreId;
    } else {
      logger.debug(
        `No vector store found for organization ${organizationId}`,
        "RAG"
      );
      return null;
    }
  } catch (error) {
    logger.error("Error fetching vector store ID:", "RAG", error);
    return null;
  }
}
