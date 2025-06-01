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
 * Determines if a file should be preprocessed based on its type
 * Returns true for file types that often have issues with OpenAI's parser
 */
function shouldPreprocessFile(fileName: string, mimeType: string): boolean {
  const fileExtension = fileName.toLowerCase().match(/\.[^.]+$/)?.[0];
  
  // Always preprocess .txt files to ensure proper encoding
  if (fileExtension === '.txt' || mimeType === 'text/plain') {
    return true;
  }
  
  // Preprocess .doc files as they're not directly supported by OpenAI
  if (fileExtension === '.doc' || mimeType === 'application/msword') {
    return true;
  }
  
  // For now, let .docx and .pdf go through directly to OpenAI
  // We can change this if we see issues
  // You can set FORCE_PDF_TEXT_EXTRACTION=true in env to force PDF text extraction
  if ((fileExtension === '.pdf' || mimeType === 'application/pdf') && 
      Deno.env.get('FORCE_PDF_TEXT_EXTRACTION') === 'true') {
    return true;
  }
  
  return false;
}

/**
 * Extracts text content from a file
 * For now, only handles text files - can be extended for other formats
 */
async function extractTextFromFile(file: File): Promise<string | null> {
  try {
    // For text files, just read the content
    if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
      const text = await file.text();
      return text;
    }
    
    // For .doc files, we would need a proper parser
    // For now, return null to indicate we can't extract
    // In production, you'd want to use a library like mammoth.js or similar
    console.log(`[DEBUG] Text extraction not implemented for file type: ${file.type}`);
    return null;
  } catch (error) {
    console.error("[ERROR] Failed to extract text from file:", error);
    return null;
  }
}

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

  // Check if we should preprocess this file
  const shouldPreprocess = shouldPreprocessFile(file.name, file.type);
  let fileToUpload: File = file;
  let extractedText: string | null = null;
  
  if (shouldPreprocess) {
    console.log(`[DEBUG] Preprocessing file: ${file.name}`);
    extractedText = await extractTextFromFile(file);
    
    if (extractedText) {
      // Create a new text file with the extracted content
      const textFileName = file.name.replace(/\.[^.]+$/, '') + '_extracted.txt';
      const textBlob = new Blob([extractedText], { type: 'text/plain' });
      fileToUpload = new File([textBlob], textFileName, { type: 'text/plain' });
      console.log(`[DEBUG] Created extracted text file: ${textFileName}`);
    } else {
      console.log(`[DEBUG] Could not extract text, uploading original file`);
    }
  }

  // Prepare form data for OpenAI
  const openAIFormData = new FormData();
  openAIFormData.append("file", fileToUpload);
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