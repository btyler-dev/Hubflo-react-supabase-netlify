/**
 * Type definitions for file-service Edge Function
 */

// Request types
export interface FileUploadRequest {
  file: File;
  purpose?: string;
  source_type?: string;
  metadata?: Record<string, unknown>;
  agent_id?: string;
  organization_id?: string;
}

export interface VectorStoreRequest {
  action: string;
  name?: string;
  vectorStoreId?: string;
  fileId?: string;
  organizationId: string;
  agentId?: string; // For agent-specific files
}

export interface TextUploadRequest {
  content: string;
  filename: string;
  agent_id?: string;
  organization_id?: string;
}

export interface FileDeleteRequest {
  fileId: string;
  agent_id?: string;
  organization_id?: string;
}

export interface FileListRequest {
  purpose?: string;
  agent_id?: string;
  organization_id?: string;
}

export interface VectorStoreFileListRequest {
  vectorStoreId: string;
}

// Agent-specific file requests
export interface AgentFilesListRequest {
  action: string;
  agent_id: string;
  organization_id: string;
}

export interface TransferFileRequest {
  action: string;
  file_id: string;
  target_agent_id: string;
  source_agent_id?: string;
  organization_id: string;
}

// Response types
export interface FileResponse {
  id: string;
  filename: string;
  bytes: number;
  created_at: string;
  purpose: string;
  status: string;
  source_type?: string;
  agent_id?: string;
}

export interface VectorStoreResponse {
  id: string;
  name: string;
  object: string;
  created_at: number;
}

export interface VectorStoreFileAttachmentResponse {
  id: string;
  object: string;
  created_at: number;
  vector_store_id: string;
  file_id: string;
}

export interface ErrorResponse {
  error: string;
  details?: string;
  timestamp: string;
}

export interface FileUploadResponse {
  id: string;
  object: string;
  bytes: number;
  created_at: number;
  filename: string;
  purpose: string;
  status: string;
  status_details?: string;
  source_type?: string;
  agent_id?: string;
  organization_id?: string;
}
