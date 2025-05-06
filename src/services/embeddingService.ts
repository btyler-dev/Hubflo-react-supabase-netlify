

// Memoize the Supabase URLs and keys
const getSupabaseUrls = (() => {
  // Cache the computed values
  let supabaseUrl: string | undefined;
  let functionsUrl: string | undefined;
  let anonKey: string | undefined;

  return () => {
    // Return cached values if already computed
    if (supabaseUrl && functionsUrl && anonKey) {
      return { supabaseUrl, functionsUrl, anonKey };
    }

    // Compute values once
    supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    functionsUrl = supabaseUrl?.replace("supabase.co", "functions.supabase.co");
    anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    return { supabaseUrl, functionsUrl, anonKey };
  };
})();

// Get Supabase URLs for functions
const { functionsUrl, anonKey } = getSupabaseUrls();

/**
 * Interface for metadata about the content being embedded
 */
export interface EmbeddingMetadata {
  document_type: string; // e.g. 'faq', 'rule', 'doc'
  source: string; // filename or url
  organization_id?: string;
  model?: string;
}

/**
 * Interface for embedding result
 */
export interface EmbeddingResult {
  id: string;
  content: string;
  source: string;
  document_type: string;
  similarity?: number;
}

/**
 * All embedding operations are handled by the Edge Function - the client just passes text
 */
export async function upsertEmbedding(
  id: string,
  text: string,
  meta: EmbeddingMetadata
) {
  try {
    const response = await fetch(`${functionsUrl}/embedding-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "upsert",
        id,
        text,
        meta,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to create embedding");
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    console.error("Error upserting embedding:", error);
    return { success: false, error };
  }
}

/**
 * Queries for similar content via Edge Function
 */
export async function queryEmbeddings(
  text: string,
  k = 5,
  organizationId?: string
): Promise<EmbeddingResult[]> {
  try {
    const response = await fetch(`${functionsUrl}/embedding-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "query",
        text,
        k,
        organization_id: organizationId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to query embeddings");
    }

    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error("Error querying embeddings:", error);
    return [];
  }
}

/**
 * Deletes an embedding via Edge Function
 */
export async function deleteEmbedding(id: string) {
  try {
    const response = await fetch(`${functionsUrl}/embedding-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "delete",
        id,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to delete embedding");
    }

    return { success: true };
  } catch (error) {
    console.error("Error deleting embedding:", error);
    return { success: false, error };
  }
}

export default {
  upsertEmbedding,
  queryEmbeddings,
  deleteEmbedding,
};
