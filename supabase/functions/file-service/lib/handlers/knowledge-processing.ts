import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  corsHeaders,
  createSuccessResponse,
  createValidationError,
  createErrorResponse,
  logFileInfo,
  formatUnknownError,
} from "../utils.ts";
import {
  OPENAI_CONFIG,
  ENV_VARS,
  DATABASE_CONFIG,
  getOpenAIURL,
  getVectorStoreFileEndpoint,
} from "../config.ts";
import type { ProcessKnowledgeItemResponse } from "../types.ts";
// Import vector store handlers directly
import {
  handleCreateVectorStore,
  handleCreateAgentVectorStore,
} from "./vector-store-operations.ts";

// Import PDF text extraction library - unpdf is designed for serverless environments
import { extractText, getDocumentProxy } from "https://esm.sh/unpdf@1.0.5";

/**
 * Handles unified processing of any knowledge item type for AI
 */
export async function handleProcessKnowledgeItem(
  req: Request,
  openAIApiKey: string,
  body: {
    knowledgeItemId: string;
    organizationId: string;
  },
): Promise<Response> {
  const { knowledgeItemId, organizationId } = body;

  if (!knowledgeItemId || !organizationId) {
    return createValidationError(
      "Knowledge item ID and organization ID are required",
    );
  }

  try {
    const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
    const supabaseServiceKey = Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the knowledge item
    const { data: knowledgeItem, error: fetchError } = await supabase
      .from(DATABASE_CONFIG.TABLES.KNOWLEDGE_ITEMS)
      .select("*")
      .eq("id", knowledgeItemId)
      .eq("organization_id", organizationId)
      .single();

    if (fetchError || !knowledgeItem) {
      console.error(
        `[DEBUG] Knowledge item not found: ${knowledgeItemId}`,
        fetchError,
      );
      return createErrorResponse("Knowledge item not found", 404, "ERROR");
    }

    console.log(
      `[DEBUG] Processing knowledge item ${knowledgeItemId} of type ${knowledgeItem.type}`,
    );

    // Set status to processing
    await updateKnowledgeItemStatus(
      supabase,
      knowledgeItemId,
      "processing",
      null,
    );

    // Process based on content availability
    const result = await processKnowledgeItemForAI(
      supabase,
      knowledgeItem,
      openAIApiKey,
    );

    if (result.success) {
      // Update final success status
      await updateKnowledgeItemStatus(
        supabase,
        knowledgeItemId,
        "completed",
        null,
        result.fileId,
        result.vectorStoreId,
      );

      console.log(
        `[DEBUG] Knowledge item ${knowledgeItemId} processed successfully`,
      );

      const response: ProcessKnowledgeItemResponse = {
        success: true,
        knowledgeItemId,
        fileId: result.fileId,
        vectorStoreId: result.vectorStoreId,
        stage: "COMPLETED",
      };

      return createSuccessResponse(response);
    } else {
      // Update failure status
      await updateKnowledgeItemStatus(
        supabase,
        knowledgeItemId,
        "failed",
        result.error,
      );

      console.error(
        `[DEBUG] Knowledge item ${knowledgeItemId} processing failed:`,
        result.error,
      );

      const response: ProcessKnowledgeItemResponse = {
        success: false,
        knowledgeItemId,
        stage: "ERROR",
        error: result.error,
      };

      return createErrorResponse(
        result.error || "Processing failed",
        500,
        "ERROR",
      );
    }
  } catch (error) {
    console.error("[ERROR] Error processing knowledge item:", error);
    const errorMessage = formatUnknownError(error);

    // Try to update error status
    try {
      const supabase = createClient(
        Deno.env.get(ENV_VARS.SUPABASE_URL)!,
        Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY)!,
      );
      await updateKnowledgeItemStatus(
        supabase,
        knowledgeItemId,
        "failed",
        errorMessage,
      );
    } catch (updateError) {
      console.error("[ERROR] Failed to update error status:", updateError);
    }

    return createErrorResponse(errorMessage, 500, "ERROR");
  }
}

/**
 * Core function that processes any knowledge item type for AI
 */
async function processKnowledgeItemForAI(
  supabase: any,
  knowledgeItem: any,
  openAIApiKey: string,
): Promise<{
  success: boolean;
  fileId?: string;
  vectorStoreId?: string;
  error?: string;
}> {
  try {
    console.log(
      `[DEBUG] Starting AI processing for ${knowledgeItem.type} item: ${knowledgeItem.id}`,
    );

    // Step 1: Prepare content based on type
    const formData = new FormData();

    if (knowledgeItem.file_path) {
      // TEMPORARY TEST: Extract text from file instead of uploading binary
      console.log(
        `[DEBUG] Downloading and extracting text from file: ${knowledgeItem.file_path}`,
      );

      const { data: fileData, error: downloadError } = await supabase.storage
        .from("knowledge_files")
        .download(knowledgeItem.file_path);

      if (downloadError || !fileData) {
        throw new Error(
          `Failed to download file: ${downloadError?.message || "File not found"}`,
        );
      }

      // Extract text content from the file
      const filename = knowledgeItem.file_name || `file_${knowledgeItem.id}`;
      const extractedText = await extractTextFromFile(fileData, filename);

      console.log(
        `[DEBUG] Extracted ${extractedText.length} characters from ${filename}`,
      );

      // Create a text file with the extracted content
      const textBlob = new Blob([extractedText], { type: "text/plain" });
      formData.append("file", textBlob, `${filename}_extracted.txt`);
      formData.append("purpose", "user_data");
    } else if (knowledgeItem.content) {
      // Content-based: Create text file from content
      console.log(
        `[DEBUG] Processing content-based item with ${knowledgeItem.content.length} characters`,
      );

      const textBlob = new Blob([knowledgeItem.content], {
        type: "text/plain",
      });
      const filename = knowledgeItem.title
        ? `${knowledgeItem.title.replace(/[^a-zA-Z0-9]/g, "_")}.txt`
        : `content_${knowledgeItem.id}.txt`;

      formData.append("file", textBlob, filename);
      formData.append("purpose", "user_data");
    } else {
      throw new Error("Knowledge item has neither file_path nor content");
    }

    // Step 2: Upload to OpenAI Files API
    console.log(`[DEBUG] Uploading to OpenAI Files API`);

    const uploadResponse = await fetch(
      getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.FILES),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
        },
        body: formData,
      },
    );

    if (!uploadResponse.ok) {
      try {
        const error = await uploadResponse.json();
        throw new Error(
          `OpenAI upload failed: ${error.error?.message || "Unknown error"}`,
        );
      } catch (parseError) {
        const errorText = await uploadResponse.text();
        throw new Error(`OpenAI upload failed: ${errorText}`);
      }
    }

    const fileData = await uploadResponse.json();
    logFileInfo(fileData, `${knowledgeItem.type} content`);

    console.log(`[DEBUG] File uploaded to OpenAI: ${fileData.id}`);

    // Update with file ID
    await updateKnowledgeItemFileId(supabase, knowledgeItem.id, fileData.id);

    // Step 3: Determine and create/find vector store using direct function calls
    const isAgentSpecific = knowledgeItem.agent_id;
    let vectorStoreResponse;

    if (isAgentSpecific) {
      console.log(
        `[DEBUG] Creating/finding agent vector store for agent: ${knowledgeItem.agent_id}`,
      );

      vectorStoreResponse = await handleCreateAgentVectorStore(
        openAIApiKey,
        knowledgeItem.agent_id,
        knowledgeItem.organization_id,
      );
    } else {
      console.log(`[DEBUG] Creating/finding organization vector store`);

      vectorStoreResponse = await handleCreateVectorStore(
        openAIApiKey,
        `org-files-${knowledgeItem.organization_id}`,
      );
    }

    if (!vectorStoreResponse.ok) {
      try {
        const error = await vectorStoreResponse.json();
        throw new Error(
          `Vector store creation failed: ${error.error || "Unknown error"}`,
        );
      } catch (parseError) {
        const errorText = await vectorStoreResponse.text();
        throw new Error(`Vector store creation failed: ${errorText}`);
      }
    }

    const vectorStoreData = await vectorStoreResponse.json();
    const vectorStoreId = vectorStoreData.id;

    console.log(`[DEBUG] Got vector store ID: ${vectorStoreId}`);

    // Step 4: Attach file to vector store with metadata
    console.log(
      `[DEBUG] Attaching file ${fileData.id} to vector store ${vectorStoreId}`,
    );

    const attachBody: any = {
      file_id: fileData.id,
    };

    // Add attributes with title and description
    if (knowledgeItem.title || knowledgeItem.description) {
      attachBody.attributes = {};
      if (knowledgeItem.title)
        attachBody.attributes.title = knowledgeItem.title;
      if (knowledgeItem.description)
        attachBody.attributes.description = knowledgeItem.description;
      if (knowledgeItem.type) attachBody.attributes.type = knowledgeItem.type;
    }

    const attachResponse = await fetch(
      getOpenAIURL(getVectorStoreFileEndpoint(vectorStoreId)),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(attachBody),
      },
    );

    if (!attachResponse.ok) {
      try {
        const error = await attachResponse.json();
        throw new Error(
          `Vector store attachment failed: ${error.error?.message || "Unknown error"}`,
        );
      } catch (parseError) {
        const errorText = await attachResponse.text();
        throw new Error(`Vector store attachment failed: ${errorText}`);
      }
    }

    console.log(`[DEBUG] File attached to vector store successfully`);

    return {
      success: true,
      fileId: fileData.id,
      vectorStoreId: vectorStoreId,
    };
  } catch (error) {
    console.error("[ERROR] Error in processKnowledgeItemForAI:", error);
    return {
      success: false,
      error: formatUnknownError(error),
    };
  }
}

/**
 * Helper function to update knowledge item status
 */
async function updateKnowledgeItemStatus(
  supabase: any,
  knowledgeItemId: string,
  status: string,
  error?: string | null,
  fileId?: string,
  vectorStoreId?: string,
): Promise<void> {
  try {
    const updateData: any = {
      vector_store_status: status,
      updated_at: new Date().toISOString(),
    };

    if (error !== undefined) {
      updateData.ai_processing_error = error;
    }

    if (fileId) {
      updateData.ai_file_id = fileId;
    }

    if (vectorStoreId) {
      updateData.vector_store_id = vectorStoreId;
    }

    if (status === "completed") {
      updateData.ai_processed = true;
    }

    const { error: updateError } = await supabase
      .from(DATABASE_CONFIG.TABLES.KNOWLEDGE_ITEMS)
      .update(updateData)
      .eq("id", knowledgeItemId);

    if (updateError) {
      console.error(
        `[DEBUG] Failed to update status for ${knowledgeItemId}:`,
        updateError,
      );
    } else {
      console.log(`[DEBUG] Updated status for ${knowledgeItemId} to ${status}`);
    }
  } catch (error) {
    console.error(
      `[DEBUG] Error updating status for ${knowledgeItemId}:`,
      error,
    );
  }
}

/**
 * Helper function to update just the AI file ID
 */
async function updateKnowledgeItemFileId(
  supabase: any,
  knowledgeItemId: string,
  fileId: string,
): Promise<void> {
  try {
    const { error: updateError } = await supabase
      .from(DATABASE_CONFIG.TABLES.KNOWLEDGE_ITEMS)
      .update({
        ai_file_id: fileId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", knowledgeItemId);

    if (updateError) {
      console.error(
        `[DEBUG] Failed to update file ID for ${knowledgeItemId}:`,
        updateError,
      );
    } else {
      console.log(`[DEBUG] Updated file ID for ${knowledgeItemId}: ${fileId}`);
    }
  } catch (error) {
    console.error(
      `[DEBUG] Error updating file ID for ${knowledgeItemId}:`,
      error,
    );
  }
}

/**
 * Helper function to get MIME type based on file extension
 */
function getMimeType(filename: string): string {
  const extension = filename.toLowerCase().split(".").pop();

  const mimeTypes: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    txt: "text/plain",
    md: "text/markdown",
    html: "text/html",
    css: "text/css",
    js: "text/javascript",
    ts: "text/typescript",
    json: "application/json",
    xml: "application/xml",
  };

  return mimeTypes[extension || ""] || "application/octet-stream";
}

/**
 * Extract text content from different file types
 */
async function extractTextFromFile(
  fileData: Blob,
  filename: string,
): Promise<string> {
  const extension = filename.toLowerCase().split(".").pop();

  try {
    switch (extension) {
      case "pdf":
        try {
          console.log(`[DEBUG] Extracting text from PDF: ${filename}`);

          // Convert Blob to Uint8Array for unpdf
          const arrayBuffer = await fileData.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);

          // Load PDF document
          const pdf = await getDocumentProxy(uint8Array);

          // Extract text from all pages
          const { totalPages, text } = await extractText(pdf, {
            mergePages: true,
          });

          console.log(
            `[DEBUG] Successfully extracted ${text.length} characters from ${totalPages} pages in ${filename}`,
          );

          if (text.trim().length === 0) {
            console.log(`[WARNING] No text content found in PDF: ${filename}`);
            return `[PDF file ${filename} contains no extractable text content. This may be a scanned document or image-based PDF.]`;
          }

          return text;
        } catch (pdfError) {
          console.error(
            `[ERROR] Failed to extract text from PDF ${filename}:`,
            pdfError,
          );
          return `[PDF Content from ${filename} - Text extraction failed: ${pdfError.message || "Unknown error"}. Please ensure this is a text-based PDF.]`;
        }

      case "txt":
      case "md":
      case "html":
      case "css":
      case "js":
      case "ts":
      case "json":
      case "xml":
        // Plain text files
        return await fileData.text();

      case "doc":
      case "docx":
        // For now, just try to extract as text (could be enhanced with mammoth.js)
        // This is a fallback - in production we'd use mammoth.js
        console.log(
          `[WARNING] DOCX extraction not fully implemented yet for file: ${filename}`,
        );
        try {
          return await fileData.text();
        } catch {
          return `[DOCX Content from ${filename} - Text extraction not available. Please convert to text format for best AI searchability.]`;
        }

      default:
        console.log(
          `[WARNING] Unsupported file type for text extraction: ${extension}`,
        );
        return `[Content from ${filename} - text extraction not supported for this file type]`;
    }
  } catch (error) {
    console.error(`[ERROR] Failed to extract text from ${filename}:`, error);
    return `[Error extracting text from ${filename}: ${error.message || "Unknown error"}]`;
  }
}
