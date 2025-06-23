import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Import our extracted modules
import {
  corsHeaders,
  validateCredentials,
  createErrorResponse,
  createSuccessResponse,
  createValidationError,
  parseRequestBody,
  isFileUploadRequest,
  extractFileUploadData,
  validateRequiredFields,
  createEmptyListResponse,
} from "./lib/utils.ts";

import {
  OPENAI_CONFIG,
  ENV_VARS,
  ERROR_MESSAGES,
  DATABASE_CONFIG,
  getOpenAIURL,
  getVectorStoreFileEndpoint,
} from "./lib/config.ts";

import type { RequestAction } from "./lib/types.ts";

// Import action handlers
import {
  handleFileUpload,
  handleDeleteFile,
  handleListFiles,
} from "./lib/handlers/file-operations.ts";

import {
  handleCreateVectorStore,
  handleCreateAgentVectorStore,
  handleAttachFile,
  handleListFilesInVectorStore,
} from "./lib/handlers/vector-store-operations.ts";

import { handleUploadTextAsFile } from "./lib/handlers/ai-processing.ts";

import { handleProcessKnowledgeItem } from "./lib/handlers/knowledge-processing.ts";

import { errorResponse } from "../_shared/errorResponse.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate credentials using extracted utility
    const { openAIApiKey } = validateCredentials();

    // Log the request information
    console.log(`[DEBUG] Processing ${req.method} request to ${req.url}`);
    console.log(`[DEBUG] Content-Type: ${req.headers.get("content-type")}`);

    // Handle file upload using extracted utility and handler
    if (isFileUploadRequest(req)) {
      const uploadData = await extractFileUploadData(req);

      if (!uploadData.file) {
        return errorResponse({
          fileName: "file-service/index.ts",
          functionName: "handler",
          status: 400,
          details: ERROR_MESSAGES.MISSING_FILE,
        });
      }

      return await handleFileUpload(req, openAIApiKey, uploadData);
    }

    // Handle JSON requests for various operations
    const body = await parseRequestBody(req);
    const { action }: { action: RequestAction } = body;

    console.log(`[DEBUG] Request body action: ${action}`);

    // Route to appropriate handler based on action
    switch (action) {
      case "createVectorStore":
        return await handleCreateVectorStore(openAIApiKey, body.name);

      case "createAgentVectorStore":
        validateRequiredFields(body, ["agentId", "organizationId"]);
        return await handleCreateAgentVectorStore(
          openAIApiKey,
          body.agentId,
          body.organizationId,
        );

      case "attachFile":
        return await handleAttachFile(
          openAIApiKey,
          body.vectorStoreId,
          body.fileId,
        );

      case "uploadTextAsFile":
        return await handleUploadTextAsFile(req, openAIApiKey, body);

      case "deleteFile":
        return await handleDeleteFile(openAIApiKey, body.fileId);

      case "listFiles":
        return await handleListFiles(openAIApiKey, body.purpose);

      case "listFilesInVectorStore":
        return await handleListFilesInVectorStore(
          openAIApiKey,
          body.vectorStoreId,
        );

      case "listAgentFiles": {
        const { agent_id, organization_id } = body;

        if (!agent_id || !organization_id) {
          return errorResponse({
            fileName: "file-service/index.ts",
            functionName: "handler",
            status: 400,
            details: "Agent ID and organization ID are required",
          });
        }

        try {
          const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
          const supabaseServiceKey = Deno.env.get(
            ENV_VARS.SUPABASE_SERVICE_ROLE_KEY,
          );

          if (!supabaseUrl || !supabaseServiceKey) {
            return errorResponse({
              fileName: "file-service/index.ts",
              functionName: "handler",
              status: 500,
              details: "Missing Supabase configuration",
            });
          }

          const supabase = createClient(supabaseUrl, supabaseServiceKey);

          // Get vector store ID for this agent
          const { data: mapping } = await supabase
            .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
            .select("vector_store_id")
            .eq("organization_id", organization_id)
            .eq("agent_id", agent_id)
            .single();

          if (!mapping?.vector_store_id) {
            return createEmptyListResponse("No vector store found for agent");
          }

          return await handleListFilesInVectorStore(
            openAIApiKey,
            mapping.vector_store_id,
          );
        } catch (error) {
          return errorResponse({
            fileName: "file-service/index.ts",
            functionName: "handler",
            status: 500,
            details: error,
          });
        }
      }

      case "transferFileToAgent": {
        const { file_id, target_agent_id, source_agent_id, organization_id } =
          body;

        if (!file_id || !target_agent_id || !organization_id) {
          return errorResponse({
            fileName: "file-service/index.ts",
            functionName: "handler",
            status: 400,
            details:
              "File ID, Target Agent ID, and Organization ID are required",
          });
        }

        // This is a placeholder - in a real implementation, this would handle
        // moving files between vector stores
        return createSuccessResponse({
          success: true,
          file_id,
          target_agent_id,
          source_agent_id,
          organization_id,
          message: "File transfer functionality not yet implemented",
        });
      }

      case "processKnowledgeItem":
        validateRequiredFields(body, ["knowledgeItemId", "organizationId"]);
        return await handleProcessKnowledgeItem(req, openAIApiKey, body);

      default:
        return errorResponse({
          fileName: "file-service/index.ts",
          functionName: "handler",
          status: 400,
          details: "Invalid action",
        });
    }
  } catch (error) {
    return errorResponse({
      fileName: "file-service/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
