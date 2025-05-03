import { supabase } from "@/integrations/supabase/client";
import { Database } from "@/types/database.types";

// Define KnowledgeItem type if not imported
export type KnowledgeItem = {
  id: string;
  title: string;
  type: string;
  content?: string | null;
  url?: string | null;
  file_path?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  file_type?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  organization_id: string;
  is_active?: boolean | null;
  ai_processed?: boolean | null;
  ai_file_id?: string | null;
};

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
 * Interface for sync results
 */
export interface SyncResults {
  success: boolean;
  totalItems: number;
  successfulItems: number;
  failedItems: number;
  errors: { id: string; error: string }[];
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

    // Note: We don't send metadata to the Edge Function because
    // OpenAI Files API doesn't support it, but we can still use
    // the metadata for logging purposes

    if (metadata) {
      console.log(`[fileService] File metadata:`, metadata);
      // Store metadata in Supabase or handle it client-side if needed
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
 * Uploads text content as a file to OpenAI for vector search
 */
export async function uploadTextContent(
  content: string,
  filename: string,
  metadata?: Record<string, string>
) {
  try {
    const { functionsUrl, anonKey } = getSupabaseUrls();

    if (!functionsUrl) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    // Convert text content to File object
    const textBlob = new Blob([content], { type: "text/plain" });
    const textFile = new File([textBlob], filename, { type: "text/plain" });

    console.log(
      `[fileService] Uploading text content as file: ${filename} (${textFile.size} bytes)`
    );

    // Use the Edge Function to upload to avoid exposing API keys
    const formData = new FormData();
    formData.append("file", textFile);
    formData.append("purpose", "assistants");

    // Add source type for potential filtering
    formData.append("source_type", "snippet");

    if (metadata) {
      console.log(`[fileService] Text content metadata:`, metadata);
    }

    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${anonKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to upload text content");
    }

    const result = await response.json();
    console.log(
      `[fileService] Text content uploaded successfully, received ID: ${result.id}`
    );

    return { success: true, data: result as FileUploadResponse };
  } catch (error) {
    console.error("[fileService] Error uploading text content:", error);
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
    const { error } = await supabase
      .from("vector_store_mappings" as any)
      .upsert(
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
      .from("vector_store_mappings" as any)
      .select("vector_store_id")
      .eq("organization_id", organizationId)
      .single();

    if (error) {
      console.error("[fileService] Error fetching vector store ID:", error);
      return { success: false, error: error.message };
    }

    if (!data) {
      return {
        success: false,
        error: "No vector store found for this organization",
      };
    }

    // Type assertion to avoid TypeScript errors with data.vector_store_id
    const vector_store_id = (data as any).vector_store_id;

    if (!vector_store_id) {
      return {
        success: false,
        error: "Vector store ID is missing",
      };
    }

    return { success: true, vectorStoreId: vector_store_id };
  } catch (error) {
    console.error("[fileService] Error getting vector store ID:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Syncs a single snippet to OpenAI's vector store
 */
export async function syncSnippet(
  snippet: KnowledgeItem,
  organizationId: string
) {
  try {
    if (snippet.type !== "snippet" || !snippet.content) {
      return {
        success: false,
        error: "Invalid snippet or missing content",
      };
    }

    // 1. Create a filename for the snippet
    const filename = `snippet_${snippet.id}_${Date.now()}.txt`;

    // 2. Prepare metadata
    const metadata = {
      title: snippet.title,
      organization_id: organizationId,
      item_id: snippet.id,
      type: "snippet",
    };

    // 3. Upload text content as a file to OpenAI
    const uploadResult = await uploadTextContent(
      snippet.content,
      filename,
      metadata
    );

    if (!uploadResult.success) {
      throw new Error(uploadResult.error as string);
    }

    // 4. Get or create vector store for this organization
    const vectorStoreResult = await getOrCreateVectorStore(
      "knowledge",
      organizationId
    );

    if (!vectorStoreResult.success) {
      throw new Error(vectorStoreResult.error as string);
    }

    // 5. Attach snippet file to vector store
    const attachResult = await attachFileToVectorStore(
      vectorStoreResult.data.id,
      uploadResult.data.id
    );

    if (!attachResult.success) {
      throw new Error(attachResult.error as string);
    }

    // 6. Update the snippet with AI processing metadata
    const { error: updateError } = await supabase
      .from("knowledge_items")
      .update({
        ai_processed: true,
        ai_file_id: uploadResult.data.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", snippet.id);

    if (updateError) {
      console.error(
        "[fileService] Error updating snippet AI status:",
        updateError
      );
      // Continue anyway since the file is already attached
    }

    return {
      success: true,
      snippet_id: snippet.id,
      file_id: uploadResult.data.id,
      vector_store_id: vectorStoreResult.data.id,
    };
  } catch (error) {
    console.error(`[fileService] Error syncing snippet ${snippet.id}:`, error);
    return {
      success: false,
      snippet_id: snippet.id,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Syncs multiple snippets to OpenAI's vector store
 */
export async function syncSnippets(
  snippets: KnowledgeItem[],
  organizationId: string
): Promise<SyncResults> {
  const results: SyncResults = {
    success: false,
    totalItems: snippets.length,
    successfulItems: 0,
    failedItems: 0,
    errors: [],
  };

  if (snippets.length === 0) {
    results.success = true;
    return results;
  }

  // Get or create vector store once for all snippets
  const vectorStoreResult = await getOrCreateVectorStore(
    "knowledge",
    organizationId
  );

  if (!vectorStoreResult.success) {
    results.errors.push({
      id: "vector-store",
      error: vectorStoreResult.error as string,
    });
    return results;
  }

  const vectorStoreId = vectorStoreResult.data.id;

  // Process each snippet
  for (const snippet of snippets) {
    try {
      if (snippet.type !== "snippet" || !snippet.content) {
        results.failedItems++;
        results.errors.push({
          id: snippet.id,
          error: "Invalid snippet or missing content",
        });
        continue;
      }

      // 1. Create a filename for the snippet
      const filename = `snippet_${snippet.id}_${Date.now()}.txt`;

      // 2. Upload text content as a file to OpenAI
      const uploadResult = await uploadTextContent(snippet.content, filename, {
        title: snippet.title,
        organization_id: organizationId,
        item_id: snippet.id,
      });

      if (!uploadResult.success) {
        results.failedItems++;
        results.errors.push({
          id: snippet.id,
          error: uploadResult.error as string,
        });
        continue;
      }

      // 3. Attach snippet file to vector store
      const attachResult = await attachFileToVectorStore(
        vectorStoreId,
        uploadResult.data.id
      );

      if (!attachResult.success) {
        results.failedItems++;
        results.errors.push({
          id: snippet.id,
          error: attachResult.error as string,
        });
        continue;
      }

      // 4. Update the snippet with AI processing metadata
      const { error: updateError } = await supabase
        .from("knowledge_items")
        .update({
          ai_processed: true,
          ai_file_id: uploadResult.data.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", snippet.id);

      if (updateError) {
        console.error(
          `[fileService] Error updating snippet ${snippet.id} AI status:`,
          updateError
        );
        // Continue anyway since the file is already attached
      }

      results.successfulItems++;
    } catch (error) {
      console.error(
        `[fileService] Error syncing snippet ${snippet.id}:`,
        error
      );
      results.failedItems++;
      results.errors.push({
        id: snippet.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  results.success = results.failedItems === 0;

  return results;
}

export default {
  uploadFile,
  uploadTextContent,
  getOrCreateVectorStore,
  attachFileToVectorStore,
  getVectorStoreIdForOrganization,
  syncSnippet,
  syncSnippets,
};
