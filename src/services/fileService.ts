import { supabase } from "@/integrations/supabase/client";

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

/**
 * Interface for file upload response
 */
export interface FileUploadResponse {
  id: string;
  object: string;
  bytes: number;
  created_at: number;
  filename: string;
  purpose: string;
  status: string;
  status_details: any;
}

/**
 * Interface for vector store response
 */
export interface VectorStoreResponse {
  id: string;
  object: string;
  created_at: number;
  name: string;
  file_counts: {
    total: number;
    completed: number;
    in_progress: number;
    failed: number;
  };
}

/**
 * Uploads a file to OpenAI and gets a file_id
 */
export async function uploadFile(
  file: File,
  metadata?: Record<string, string>
) {
  try {
    const { functionsUrl, anonKey } = getSupabaseUrls();

    if (!functionsUrl) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    // Use the Edge Function to upload to avoid exposing API keys
    const formData = new FormData();
    formData.append("file", file);
    formData.append("purpose", "assistants");

    if (metadata) {
      formData.append("metadata", JSON.stringify(metadata));
    }

    console.log(
      `[fileService] Uploading file ${file.name} (${file.size} bytes)`
    );

    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${anonKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to upload file");
    }

    const result = await response.json();
    console.log(
      `[fileService] File uploaded successfully, received ID: ${result.id}`
    );

    return { success: true, data: result as FileUploadResponse };
  } catch (error) {
    console.error("[fileService] Error uploading file:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Creates a vector store or gets an existing one
 */
export async function getOrCreateVectorStore(
  name: string,
  organizationId: string
) {
  try {
    const { functionsUrl, anonKey } = getSupabaseUrls();

    if (!functionsUrl) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    // Create a name that includes the organization ID to ensure uniqueness
    const fullName = `${name}-${organizationId}`;

    console.log(`[fileService] Getting or creating vector store: ${fullName}`);

    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "createVectorStore",
        name: fullName,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to create vector store");
    }

    const result = await response.json();
    console.log(
      `[fileService] Vector store operation successful, ID: ${result.id}`
    );

    // Also save the mapping in our database for future reference
    const { error } = await supabase.from("vector_store_mappings").upsert(
      {
        organization_id: organizationId,
        vector_store_id: result.id,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "organization_id",
      }
    );

    if (error) {
      console.error("[fileService] Error saving vector store mapping:", error);
      // Continue anyway since we have the vector store ID
    }

    return { success: true, data: result as VectorStoreResponse };
  } catch (error) {
    console.error("[fileService] Error with vector store operation:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Attaches a file to a vector store
 */
export async function attachFileToVectorStore(
  vectorStoreId: string,
  fileId: string
) {
  try {
    const { functionsUrl, anonKey } = getSupabaseUrls();

    if (!functionsUrl) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    console.log(
      `[fileService] Attaching file ${fileId} to vector store ${vectorStoreId}`
    );

    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "attachFile",
        vectorStoreId,
        fileId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error || "Failed to attach file to vector store"
      );
    }

    const result = await response.json();
    console.log(`[fileService] File attached successfully to vector store`);

    return { success: true, data: result };
  } catch (error) {
    console.error("[fileService] Error attaching file to vector store:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Gets the vector store ID for an organization
 */
export async function getVectorStoreIdForOrganization(organizationId: string) {
  try {
    const { data, error } = await supabase
      .from("vector_store_mappings")
      .select("vector_store_id")
      .eq("organization_id", organizationId)
      .single();

    if (error) {
      console.error("[fileService] Error fetching vector store ID:", error);
      return { success: false, error: error.message };
    }

    if (!data?.vector_store_id) {
      return {
        success: false,
        error: "No vector store found for this organization",
      };
    }

    return { success: true, vectorStoreId: data.vector_store_id };
  } catch (error) {
    console.error("[fileService] Error getting vector store ID:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export default {
  uploadFile,
  getOrCreateVectorStore,
  attachFileToVectorStore,
  getVectorStoreIdForOrganization,
};
