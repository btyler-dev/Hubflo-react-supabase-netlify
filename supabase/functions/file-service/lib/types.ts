// Type definitions for file-service Edge Function

export interface FileUploadRequest {
  file: File;
  purpose?: string;
  source_type?: string;
  agent_id?: string;
  organization_id?: string;
}

export interface VectorStoreRequest {
  action: string;
  name?: string;
  vectorStoreId?: string;
  fileId?: string;
  organizationId?: string;
  agentId?: string;
}

export interface AgentVectorStoreRequest {
  action: "createAgentVectorStore";
  agentId: string;
  organizationId: string;
}

export interface AttachFileRequest {
  action: "attachFile";
  vectorStoreId: string;
  fileId: string;
}

export interface TextUploadRequest {
  action: "uploadTextAsFile";
  content: string;
  filename: string;
  agent_id?: string;
  organization_id?: string;
}

export interface FileDeleteRequest {
  action: "deleteFile";
  fileId: string;
}

export interface ListFilesRequest {
  action: "listFiles";
  purpose?: string;
}

export interface ListFilesInVectorStoreRequest {
  action: "listFilesInVectorStore";
  vectorStoreId: string;
}

export interface ListAgentFilesRequest {
  action: "listAgentFiles";
  agent_id: string;
  organization_id: string;
}

export interface TransferFileRequest {
  action: "transferFileToAgent";
  file_id: string;
  target_agent_id: string;
  source_agent_id?: string;
  organization_id: string;
}

export interface ProcessLinkRequest {
  action: "processLinkForAI";
  linkId: string;
  organizationId: string;
  agentId?: string;
}

export interface ProcessKnowledgeItemRequest {
  action: "processKnowledgeItem";
  knowledgeItemId: string;
  organizationId: string;
}

// Response types
export interface FileResponse {
  id: string;
  filename: string;
  bytes: number;
  created_at: string;
  purpose: string;
  status?: string;
  source_type?: string;
}

export interface VectorStoreResponse {
  id: string;
  name: string;
  created_at: string;
  file_counts?: {
    in_progress: number;
    completed: number;
    failed: number;
    cancelled: number;
    total: number;
  };
}

export interface ErrorResponse {
  error: string;
  details?: string;
  timestamp: string;
  stage?: string;
}

export interface SuccessResponse {
  success: boolean;
  message?: string;
  data?: any;
}

export interface AgentFilesResponse {
  agent_id: string;
  organization_id: string;
  vector_store_id?: string;
  files: FileResponse[];
  message?: string;
  error?: string;
}

export interface ProcessLinkResponse {
  success: boolean;
  fileId?: string;
  stage: "PROCESSING" | "FINALIZING" | "COMPLETED" | "ERROR";
  error?: string;
}

export interface ProcessKnowledgeItemResponse {
  success: boolean;
  knowledgeItemId: string;
  fileId?: string;
  vectorStoreId?: string;
  stage: "PROCESSING" | "FINALIZING" | "COMPLETED" | "ERROR";
  error?: string;
}

// OpenAI API types
export interface OpenAIFileData {
  id: string;
  object: string;
  bytes: number;
  created_at: number;
  filename: string;
  purpose: string;
}

export interface OpenAIVectorStore {
  id: string;
  object: string;
  created_at: number;
  name: string;
  usage_bytes: number;
  file_counts: {
    in_progress: number;
    completed: number;
    failed: number;
    cancelled: number;
    total: number;
  };
  status: string;
  expires_after?: {
    anchor: string;
    days: number;
  };
  expires_at?: number;
  last_active_at?: number;
  metadata?: Record<string, any>;
}

export interface OpenAIErrorResponse {
  error: {
    message: string;
    type: string;
    param?: string;
    code?: string;
  };
}

// Database types
export interface VectorStoreMappingInsert {
  organization_id: string;
  agent_id: string | null;
  vector_store_id: string;
  created_at: string;
}

export interface KnowledgeItemUpdate {
  ai_processed: boolean;
  ai_file_id: string;
  ai_processing_error?: string;
  vector_store_id?: string;
  vector_store_status?: string;
  updated_at: string;
}

// Utility types
export type RequestAction = 
  | "createVectorStore"
  | "createAgentVectorStore" 
  | "attachFile"
  | "uploadTextAsFile"
  | "deleteFile"
  | "listFiles"
  | "listFilesInVectorStore"
  | "listAgentFiles"
  | "transferFileToAgent"
  | "processLinkForAI"
  | "processKnowledgeItem";

export type HTTPMethod = "GET" | "POST" | "DELETE" | "PUT" | "PATCH";

export type OpenAIEndpoint = 
  | "/files"
  | "/vector_stores"
  | "/vector_stores/{vector_store_id}/files"
  | "/vector_stores/{vector_store_id}/file_batches"; 