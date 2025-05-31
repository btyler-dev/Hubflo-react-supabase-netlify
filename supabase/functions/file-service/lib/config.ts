// Configuration constants for file-service Edge Function

/**
 * OpenAI API Configuration
 */
export const OPENAI_CONFIG = {
  // API Base URL
  BASE_URL: "https://api.openai.com/v1",
  
  // API Endpoints
  ENDPOINTS: {
    FILES: "/files",
    VECTOR_STORES: "/vector_stores",
    VECTOR_STORE_FILES: "/vector_stores/{vector_store_id}/files",
    VECTOR_STORE_FILE_BATCHES: "/vector_stores/{vector_store_id}/file_batches",
  },
  
  // Request timeout in milliseconds
  REQUEST_TIMEOUT: 30000, // 30 seconds
  
  // Headers
  HEADERS: {
    ASSISTANTS_BETA: "assistants=v2",
  },
  
  // File purposes
  FILE_PURPOSES: {
    USER_DATA: "user_data",
    ASSISTANTS: "assistants",
  }
} as const;

/**
 * Vector Store Configuration
 */
export const VECTOR_STORE_CONFIG = {
  // Naming patterns
  NAMING: {
    ORG_PREFIX: "org-files-",
    AGENT_PREFIX: "agent-files-",
  },
  
  // Polling configuration for batch operations
  POLLING: {
    INTERVAL: 1000, // 1 second
    MAX_ATTEMPTS: 60, // 60 seconds total timeout
  },
  
  // Batch statuses
  BATCH_STATUS: {
    IN_PROGRESS: "in_progress",
    COMPLETED: "completed",
    FAILED: "failed",
    CANCELLED: "cancelled",
  }
} as const;

/**
 * File Upload Configuration
 */
export const FILE_CONFIG = {
  // Default file purpose
  DEFAULT_PURPOSE: "user_data",
  
  // File size limits (OpenAI limits)
  SIZE_LIMITS: {
    MAX_FILE_SIZE: 20 * 1024 * 1024, // 20MB in bytes
  },
  
  // Supported file types for assistants
  SUPPORTED_TYPES: [
    "application/pdf",
    "text/plain",
    "text/markdown",
    "application/json",
    "text/csv",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
} as const;

/**
 * Database Configuration
 */
export const DATABASE_CONFIG = {
  // Table names
  TABLES: {
    KNOWLEDGE_ITEMS: "knowledge_items",
    VECTOR_STORE_MAPPINGS: "vector_store_mappings",
  },
  
  // Database field names
  FIELDS: {
    AI_PROCESSED: "ai_processed",
    AI_FILE_ID: "ai_file_id",
    UPDATED_AT: "updated_at",
    CREATED_AT: "created_at",
  }
} as const;

/**
 * HTTP Response Configuration
 */
export const HTTP_CONFIG = {
  // Status codes
  STATUS: {
    OK: 200,
    BAD_REQUEST: 400,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500,
  },
  
  // Content types
  CONTENT_TYPES: {
    JSON: "application/json",
    MULTIPART: "multipart/form-data",
    TEXT: "text/plain",
  }
} as const;

/**
 * Logging Configuration
 */
export const LOGGING_CONFIG = {
  // Log prefixes
  PREFIXES: {
    DEBUG: "[DEBUG]",
    ERROR: "[ERROR]",
    WARNING: "[WARNING]",
    INFO: "[INFO]",
  },
  
  // Log contexts
  CONTEXTS: {
    OPENAI: "OpenAI",
    VECTOR_STORE: "Vector Store",
    FILE_UPLOAD: "File Upload",
    DATABASE: "Database",
    GENERAL: "General",
  }
} as const;

/**
 * Error Messages
 */
export const ERROR_MESSAGES = {
  MISSING_API_KEY: "Missing OpenAI API key",
  MISSING_FILE: "No file provided",
  INVALID_JSON: "Invalid JSON in request body",
  INVALID_ACTION: "Invalid action",
  MISSING_VECTOR_STORE_ID: "Vector store ID is required",
  MISSING_FILE_ID: "File ID is required",
  MISSING_CONTENT: "Content and filename are required",
  MISSING_AGENT_ORG: "Agent ID and Organization ID are required",
  MISSING_LINK_ORG: "Link ID and organization ID are required",
  MISSING_TRANSFER_FIELDS: "File ID, Target Agent ID, and Organization ID are required",
  NO_CONTENT_FOR_PROCESSING: "No content available for AI processing",
  SUPABASE_CONFIG_MISSING: "Missing Supabase configuration",
} as const;

/**
 * Success Messages
 */
export const SUCCESS_MESSAGES = {
  FILE_UPLOADED: "File uploaded successfully",
  FILE_DELETED: "File deleted successfully",
  FILE_ATTACHED: "File attached to vector store successfully",
  VECTOR_STORE_CREATED: "Vector store created successfully",
  TRANSFER_PLACEHOLDER: "File transfer functionality not yet implemented",
} as const;

/**
 * Processing Stages for AI operations
 */
export const PROCESSING_STAGES = {
  PROCESSING: "PROCESSING",
  FINALIZING: "FINALIZING", 
  COMPLETED: "COMPLETED",
  ERROR: "ERROR",
} as const;

/**
 * Environment Variables
 */
export const ENV_VARS = {
  OPENAI_API_KEY: "OPENAI_API_KEY",
  SUPABASE_URL: "SUPABASE_URL",
  SUPABASE_SERVICE_ROLE_KEY: "SUPABASE_SERVICE_ROLE_KEY",
} as const;

/**
 * Helper function to get OpenAI API URL
 */
export function getOpenAIURL(endpoint: string): string {
  return `${OPENAI_CONFIG.BASE_URL}${endpoint}`;
}

/**
 * Helper function to get vector store file endpoint
 */
export function getVectorStoreFileEndpoint(vectorStoreId: string): string {
  return OPENAI_CONFIG.ENDPOINTS.VECTOR_STORE_FILES.replace(
    "{vector_store_id}",
    vectorStoreId
  );
}

/**
 * Helper function to get vector store file batches endpoint
 */
export function getVectorStoreFileBatchEndpoint(vectorStoreId: string): string {
  return OPENAI_CONFIG.ENDPOINTS.VECTOR_STORE_FILE_BATCHES.replace(
    "{vector_store_id}",
    vectorStoreId
  );
} 