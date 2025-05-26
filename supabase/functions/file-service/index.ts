import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

import {
  corsHeaders,
  createErrorResponse,
  createSuccessResponse,
  validateCredentials,
} from "@/utils.ts";
import * as logger from "@/logger.ts";
import * as fileService from "@/file-service.ts";
import * as vectorStoreService from "@/vector-store-service.ts";
import {
  FileUploadRequest,
  TextUploadRequest,
  FileDeleteRequest,
  FileListRequest,
  VectorStoreFileListRequest,
  AgentFilesListRequest,
  TransferFileRequest,
  VectorStoreRequest,
} from "@/types.ts";

/**
 * Main entry point for the file-service edge function
 */
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate API credentials
    const { openAIApiKey } = validateCredentials();

    // Handle file upload (multipart/form-data)
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      return await handleFileUpload(req, openAIApiKey);
    }

    // Parse JSON request
    const body = await req.json();

    // Extract action from request
    const { action } = body;

    logger.info(`Processing ${action} request`, "GENERAL");

    // Route to appropriate handler based on action
    switch (action) {
      case "createVectorStore":
        return await handleCreateVectorStore(body, openAIApiKey);
      case "attachFile":
        return await handleAttachFile(body, openAIApiKey);
      case "uploadTextAsFile":
        return await handleUploadTextAsFile(body, openAIApiKey);
      case "deleteFile":
        return await handleDeleteFile(body, openAIApiKey);
      case "listFiles":
        return await handleListFiles(body, openAIApiKey);
      case "listFilesInVectorStore":
        return await handleListFilesInVectorStore(body, openAIApiKey);
      // New agent-specific actions
      case "listAgentFiles":
        return await handleListAgentFiles(body, openAIApiKey);
      case "transferFile":
        return await handleTransferFile(body, openAIApiKey);
      case "createAgentVectorStore":
        return await handleCreateAgentVectorStore(body, openAIApiKey);
      default:
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error) {
    logger.error("Unhandled error in file-service:", "GENERAL", error);
    return createErrorResponse(error);
  }
});

/**
 * Handle file upload request
 */
async function handleFileUpload(
  req: Request,
  apiKey: string
): Promise<Response> {
  const uploadStartTime = Date.now();

  try {
    logger.info("🚀 Processing file upload request", "UPLOAD");

    // Parse form data
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const purpose = (formData.get("purpose") as string) || "assistants";
    const sourceType = (formData.get("source_type") as string) || null;

    // Get agent_id and organization_id if provided
    const agentId = (formData.get("agent_id") as string) || null;
    const organizationId = (formData.get("organization_id") as string) || null;

    // Validate request
    if (!file) {
      logger.error("No file provided in upload request", "UPLOAD");
      return new Response(
        JSON.stringify({ error: "No file provided in the request" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Log detailed file upload information
    logger.logFileUpload(file, purpose, sourceType, agentId, organizationId);

    // Upload the file to OpenAI
    logger.info("📤 Starting file upload to OpenAI", "UPLOAD");
    const fileUploadStartTime = Date.now();

    const result = await fileService.uploadFile(
      file,
      purpose,
      sourceType,
      apiKey,
      agentId || undefined,
      organizationId || undefined
    );

    const fileUploadEndTime = Date.now();
    logger.logTiming(
      "File upload to OpenAI",
      fileUploadStartTime,
      fileUploadEndTime
    );

    logger.success(`File uploaded to OpenAI successfully`, "UPLOAD", {
      fileId: result.id,
      filename: result.filename,
      bytes: result.bytes,
      purpose: result.purpose,
    });

    // If agent ID and organization ID are provided, handle vector store attachment
    if (agentId && organizationId) {
      try {
        logger.info(
          `🔗 Processing agent-specific vector store attachment`,
          "VECTOR"
        );
        const vectorStoreStartTime = Date.now();

        // Get or create the agent's vector store
        const vectorStore =
          await vectorStoreService.getOrCreateAgentVectorStore(
            agentId,
            organizationId,
            apiKey
          );

        logger.logVectorStoreOperation(
          "get_or_create",
          vectorStore.id,
          result.id,
          true
        );

        // Attach the file to the agent's vector store
        await vectorStoreService.attachFileToVectorStore(
          vectorStore.id,
          result.id,
          apiKey
        );

        const vectorStoreEndTime = Date.now();
        logger.logTiming(
          "Vector store attachment",
          vectorStoreStartTime,
          vectorStoreEndTime
        );

        logger.logVectorStoreOperation(
          "attach_file",
          vectorStore.id,
          result.id,
          true
        );
        logger.success(
          `File attached to agent vector store successfully`,
          "VECTOR",
          {
            vectorStoreId: vectorStore.id,
            fileId: result.id,
            agentId,
            organizationId,
          }
        );
      } catch (vectorError) {
        logger.logVectorStoreOperation(
          "attach_file",
          "unknown",
          result.id,
          false
        );
        logger.error(
          "Error handling agent vector store:",
          "VECTOR",
          vectorError
        );
        // Continue despite vector store error, since the file is already uploaded
        logger.info(
          "Continuing despite vector store error - file upload was successful",
          "UPLOAD"
        );
      }
    }

    const totalEndTime = Date.now();
    logger.logTiming(
      "Complete file upload process",
      uploadStartTime,
      totalEndTime
    );

    logger.success("🎉 File upload process completed successfully", "UPLOAD", {
      fileId: result.id,
      filename: result.filename,
      totalDuration: `${totalEndTime - uploadStartTime}ms`,
      hasVectorStore: !!(agentId && organizationId),
    });

    return createSuccessResponse(result);
  } catch (error) {
    const errorEndTime = Date.now();
    logger.logTiming(
      "Failed file upload process",
      uploadStartTime,
      errorEndTime
    );
    logger.error("❌ Error processing file upload:", "UPLOAD", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle create vector store request
 */
async function handleCreateVectorStore(
  body: VectorStoreRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing create vector store request", "VECTOR");

    const { name } = body;

    // Validate request
    if (!name) {
      return new Response(
        JSON.stringify({ error: "Vector store name is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create the vector store
    const result = await vectorStoreService.getOrCreateVectorStore(
      name,
      apiKey
    );

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error creating vector store:", "VECTOR", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle create agent vector store request
 */
async function handleCreateAgentVectorStore(
  body: VectorStoreRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing create agent vector store request", "VECTOR");

    const { agentId, organizationId } = body;

    // Validate request
    if (!agentId || !organizationId) {
      return new Response(
        JSON.stringify({ error: "Agent ID and Organization ID are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create the agent vector store
    const result = await vectorStoreService.getOrCreateAgentVectorStore(
      agentId,
      organizationId,
      apiKey
    );

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error creating agent vector store:", "VECTOR", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle attach file to vector store request
 */
async function handleAttachFile(
  body: VectorStoreRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing attach file request", "VECTOR");

    const { vectorStoreId, fileId } = body;

    // Validate request
    if (!vectorStoreId || !fileId) {
      return new Response(
        JSON.stringify({ error: "Vector store ID and file ID are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Attach the file to the vector store
    const result = await vectorStoreService.attachFileToVectorStore(
      vectorStoreId,
      fileId,
      apiKey
    );

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error attaching file to vector store:", "VECTOR", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle upload text as file request
 */
async function handleUploadTextAsFile(
  body: TextUploadRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing upload text as file request", "UPLOAD");

    const { content, filename, agent_id, organization_id } = body;

    // Validate request
    if (!content || !filename) {
      return new Response(
        JSON.stringify({ error: "Content and filename are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Upload the text as a file
    const result = await fileService.uploadTextAsFile(
      content,
      filename,
      apiKey,
      agent_id,
      organization_id
    );

    // If agent ID and organization ID are provided, handle vector store attachment
    if (agent_id && organization_id) {
      try {
        logger.info(
          `Processing agent-specific vector store for text file`,
          "VECTOR"
        );

        // Get or create the agent's vector store
        const vectorStore =
          await vectorStoreService.getOrCreateAgentVectorStore(
            agent_id,
            organization_id,
            apiKey
          );

        // Attach the file to the agent's vector store
        await vectorStoreService.attachFileToVectorStore(
          vectorStore.id,
          result.id,
          apiKey
        );

        logger.info(
          `Text file attached to agent vector store: ${vectorStore.id}`,
          "VECTOR"
        );
      } catch (vectorError) {
        logger.error(
          "Error handling agent vector store:",
          "VECTOR",
          vectorError
        );
        // Continue despite vector store error, since the file is already uploaded
      }
    }

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error uploading text as file:", "UPLOAD", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle delete file request
 */
async function handleDeleteFile(
  body: FileDeleteRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing delete file request", "DELETE");

    const { fileId, agent_id } = body;

    // Validate request
    if (!fileId) {
      return new Response(JSON.stringify({ error: "File ID is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Delete the file
    const result = await fileService.deleteFile(fileId, apiKey, agent_id);

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error deleting file:", "DELETE", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle list files request
 */
async function handleListFiles(
  body: FileListRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing list files request", "FILE");

    const { purpose, agent_id } = body;

    // List files from OpenAI
    const result = await fileService.listFiles(apiKey, purpose, agent_id);

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error listing files:", "FILE", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle list files in vector store request
 */
async function handleListFilesInVectorStore(
  body: VectorStoreFileListRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing list files in vector store request", "VECTOR");

    const { vectorStoreId } = body;

    // Validate request
    if (!vectorStoreId) {
      return new Response(
        JSON.stringify({ error: "Vector store ID is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // List files in the vector store
    const result = await vectorStoreService.listFilesInVectorStore(
      vectorStoreId,
      apiKey
    );

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error listing files in vector store:", "VECTOR", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle list agent files request
 */
async function handleListAgentFiles(
  body: AgentFilesListRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing list agent files request", "FILE");

    const { agent_id, organization_id } = body;

    // Validate request
    if (!agent_id || !organization_id) {
      return new Response(
        JSON.stringify({ error: "Agent ID and Organization ID are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    try {
      // Get the agent's vector store
      const vectorStore = await vectorStoreService.getOrCreateAgentVectorStore(
        agent_id,
        organization_id,
        apiKey
      );

      // Get files from that vector store
      const result = await vectorStoreService.listFilesInVectorStore(
        vectorStore.id,
        apiKey
      );

      return createSuccessResponse({
        agent_id,
        organization_id,
        vector_store_id: vectorStore.id,
        files: result.data,
      });
    } catch (vectorStoreError) {
      logger.error(
        "Error with agent vector store:",
        "VECTOR",
        vectorStoreError
      );

      // Fallback to regular file listing filtered by agent ID
      const allFiles = await fileService.listFiles(apiKey, undefined, agent_id);

      return createSuccessResponse({
        agent_id,
        organization_id,
        files: allFiles.data,
        message:
          "Retrieved from general file list, agent vector store error occurred",
      });
    }
  } catch (error) {
    logger.error("Error listing agent files:", "FILE", error);
    return createErrorResponse(error);
  }
}

/**
 * Handle transfer file request
 */
async function handleTransferFile(
  body: TransferFileRequest,
  apiKey: string
): Promise<Response> {
  try {
    logger.info("Processing transfer file request", "FILE");

    const { file_id, target_agent_id, source_agent_id, organization_id } = body;

    // Validate request
    if (!file_id || !target_agent_id || !organization_id) {
      return new Response(
        JSON.stringify({
          error: "File ID, Target Agent ID, and Organization ID are required",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Transfer the file
    const result = await fileService.transferFile(
      file_id,
      target_agent_id,
      source_agent_id || null,
      organization_id,
      apiKey
    );

    // This would also handle:
    // 1. Removing the file from the source agent's vector store (if applicable)
    // 2. Adding the file to the target agent's vector store
    // These operations would be implemented in a real system

    return createSuccessResponse(result);
  } catch (error) {
    logger.error("Error transferring file:", "FILE", error);
    return createErrorResponse(error);
  }
}
