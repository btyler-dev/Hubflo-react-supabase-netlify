import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { 
  corsHeaders, 
  createSuccessResponse, 
  createValidationError,
  logFileInfo,
  createAgentVectorStoreName,
  formatUnknownError,
  handleFileNotFound
} from "../utils.ts";
import { 
  OPENAI_CONFIG, 
  ENV_VARS, 
  ERROR_MESSAGES,
  getOpenAIURL,
  getVectorStoreFileEndpoint
} from "../config.ts";
import type { FileUploadRequest } from "../types.ts";

/**
 * Handles file upload to OpenAI with optional vector store attachment
 */
export async function handleFileUpload(
  req: Request,
  openAIApiKey: string,
  uploadData: {
    file: File;
    purpose: string;
    sourceType: string | null;
    agentId: string | null;
    organizationId: string | null;
  }
): Promise<Response> {
  const { file, purpose, sourceType, agentId, organizationId } = uploadData;

  // Log information about the upload
  console.log(
    `Uploading file: ${file.name}, size: ${file.size} bytes, type: ${
      file.type
    }, source: ${sourceType || "unknown"}, agent: ${agentId || "none"}, org: ${organizationId || "none"}`
  );

  // Prepare form data for OpenAI
  const openAIFormData = new FormData();
  openAIFormData.append("file", file);
  openAIFormData.append("purpose", purpose);

  // Upload to OpenAI
  const uploadResponse = await fetch(getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.FILES), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAIApiKey}`,
    },
    body: openAIFormData,
  });

  if (!uploadResponse.ok) {
    let errorMessage = "Unknown error";
    try {
      const error = await uploadResponse.json();
      errorMessage = error.error?.message || "Unknown error";
    } catch (parseError) {
      // If JSON parsing fails, try to get text response
      try {
        const errorText = await uploadResponse.text();
        errorMessage = errorText || `HTTP ${uploadResponse.status}`;
      } catch (textError) {
        errorMessage = `HTTP ${uploadResponse.status}`;
      }
    }
    
    throw new Error(`OpenAI API error: ${uploadResponse.status} - ${errorMessage}`);
  }

  const data = await uploadResponse.json();

  // Log detailed file information using extracted utility
  logFileInfo(data, "file upload");

  // Add source_type to response if it was provided
  if (sourceType) {
    data.source_type = sourceType;
  }

  // If agent_id and organization_id are provided, try to attach to agent vector store
  if (agentId && organizationId) {
    try {
      console.log(
        `[DEBUG] Processing agent-specific vector store for agent ${agentId}`
      );

      // Create agent-specific vector store name using extracted utility
      const vectorStoreName = createAgentVectorStoreName(agentId);

      // Try to get or create the vector store
      let vectorStoreId = null;

      // First try to list existing vector stores to find the agent's store
      try {
        const listResponse = await fetch(
          getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.VECTOR_STORES),
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${openAIApiKey}`,
              "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
              "Content-Type": "application/json",
            },
          }
        );

        if (listResponse.ok) {
          const vectorStores = await listResponse.json();
          const existingStore = vectorStores.data?.find(
            (store: any) => store.name === vectorStoreName
          );

          if (existingStore) {
            vectorStoreId = existingStore.id;
            console.log(
              `[DEBUG] Found existing agent vector store: ${vectorStoreId}`
            );
          }
        }
      } catch (listError: unknown) {
        const errorMessage = formatUnknownError(listError);
        console.log(
          `[DEBUG] Could not list vector stores: ${errorMessage}`
        );
      }

      // If no existing store found, create a new one
      if (!vectorStoreId) {
        try {
          const createResponse = await fetch(
            getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.VECTOR_STORES),
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${openAIApiKey}`,
                "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ name: vectorStoreName }),
            }
          );

          if (createResponse.ok) {
            const newStore = await createResponse.json();
            vectorStoreId = newStore.id;
            console.log(
              `[DEBUG] Created new agent vector store: ${vectorStoreId}`
            );
          } else {
            console.log(
              `[DEBUG] Could not create vector store: ${createResponse.status}`
            );
          }
        } catch (createError: unknown) {
          const errorMessage = formatUnknownError(createError);
          console.log(
            `[DEBUG] Error creating vector store: ${errorMessage}`
          );
        }
      }

      // If we have a vector store, attach the file
      if (vectorStoreId) {
        try {
          const attachResponse = await fetch(
            getOpenAIURL(getVectorStoreFileEndpoint(vectorStoreId)),
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${openAIApiKey}`,
                "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ file_id: data.id }),
            }
          );

          if (attachResponse.ok) {
            console.log(
              `[DEBUG] File attached to agent vector store successfully`
            );
          } else {
            console.log(
              `[DEBUG] Could not attach file to vector store: ${attachResponse.status}`
            );
          }
        } catch (attachError: unknown) {
          const errorMessage = formatUnknownError(attachError);
          console.log(
            `[DEBUG] Error attaching file to vector store: ${errorMessage}`
          );
        }
      }
    } catch (vectorError: unknown) {
      const errorMessage = formatUnknownError(vectorError);
      console.log(
        `[DEBUG] Vector store processing failed, but file upload succeeded: ${errorMessage}`
      );
    }
  }

  return createSuccessResponse(data);
}

/**
 * Handles file deletion from OpenAI
 */
export async function handleDeleteFile(
  openAIApiKey: string,
  fileId: string
): Promise<Response> {
  if (!fileId) {
    return createValidationError("File ID is required");
  }

  try {
    const deleteResponse = await fetch(
      `https://api.openai.com/v1/files/${fileId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!deleteResponse.ok) {
      // Handle 404 Not Found gracefully
      if (deleteResponse.status === 404) {
        return handleFileNotFound(fileId);
      }

      let errorMessage = "Unknown error";
      try {
        const error = await deleteResponse.json();
        errorMessage = error.error?.message || "Unknown error";
      } catch (parseError) {
        // If JSON parsing fails, try to get text response
        try {
          const errorText = await deleteResponse.text();
          errorMessage = errorText || `HTTP ${deleteResponse.status}`;
        } catch (textError) {
          errorMessage = `HTTP ${deleteResponse.status}`;
        }
      }
      
      throw new Error(`OpenAI API error: ${deleteResponse.status} - ${errorMessage}`);
    }

    const data = await deleteResponse.json();
    return createSuccessResponse(data);
  } catch (error) {
    console.error("[ERROR] Error deleting file:", error);
    throw error;
  }
}

/**
 * Handles listing files from OpenAI
 */
export async function handleListFiles(
  openAIApiKey: string,
  purpose?: string
): Promise<Response> {
  let url = "https://api.openai.com/v1/files";
  if (purpose) {
    url += `?purpose=${purpose}`;
  }

  const listResponse = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${openAIApiKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!listResponse.ok) {
    let errorMessage = "Unknown error";
    try {
      const error = await listResponse.json();
      errorMessage = error.error?.message || "Unknown error";
    } catch (parseError) {
      // If JSON parsing fails, try to get text response
      try {
        const errorText = await listResponse.text();
        errorMessage = errorText || `HTTP ${listResponse.status}`;
      } catch (textError) {
        errorMessage = `HTTP ${listResponse.status}`;
      }
    }
    
    throw new Error(`OpenAI API error: ${listResponse.status} - ${errorMessage}`);
  }

  const data = await listResponse.json();
  return createSuccessResponse(data);
} 