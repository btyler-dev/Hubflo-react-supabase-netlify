# File Service Edge Function Refactoring Plan

**Created:** 2024-12-19
**Last Updated:** 2024-12-19

## Overview

This document outlines the plan for refactoring the `file-service` Edge Function to follow best practices and match the structure of other Edge Functions like `extract-form-fields` and `chat-with-agent`. This refactoring will prepare the function for the agent-specific file search feature implementation.

## Current Issues

- **Monolithic Structure**: The current `index.ts` is ~680 lines, far exceeding the recommended size of 150 lines
- **Mixed Concerns**: HTTP handling, OpenAI API calls, error handling, and business logic are mixed
- **Limited Modularity**: The lack of separation makes it difficult to add new features like agent-specific file handling
- **No Type Safety**: Missing TypeScript interfaces for request/response objects
- **Inconsistent Error Handling**: Error handling is spread throughout the code
- **Limited Logging**: No standardized logging approach

## Refactoring Goals

1. **Modular Structure**: Split the code into smaller, focused modules
2. **Type Safety**: Add comprehensive TypeScript interfaces
3. **Improved Error Handling**: Centralize error handling
4. **Enhanced Logging**: Implement a structured logging system
5. **Prepare for Agent Features**: Make it easy to add agent-specific file handling

## Folder Structure

```
supabase/functions/file-service/
├── index.ts                   # Main entry point (≤ 150 lines)
├── deno.json                  # Module configuration
├── config.toml                # Supabase config
└── lib/                       # Helper modules
    ├── types.ts               # TypeScript interfaces
    ├── utils.ts               # General utilities
    ├── logger.ts              # Logging utilities
    ├── file-service.ts        # File operations
    ├── vector-store-service.ts # Vector store operations
    └── openai-service.ts      # OpenAI API interactions
```

## Module Breakdown

### 1. index.ts (Entry Point)

- Handle HTTP requests and CORS
- Parse request body and validate input
- Route to appropriate service functions
- Return formatted responses
- Catch and handle errors

### 2. lib/types.ts

```typescript
// Request types
export interface FileUploadRequest {
  file: File;
  purpose?: string;
  source_type?: string;
  metadata?: Record<string, unknown>;
}

export interface VectorStoreRequest {
  action: string;
  name?: string;
  vectorStoreId?: string;
  fileId?: string;
  organizationId?: string;
  agentId?: string; // For agent-specific files
}

export interface TextUploadRequest {
  content: string;
  filename: string;
}

export interface FileDeleteRequest {
  fileId: string;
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
}

export interface VectorStoreResponse {
  id: string;
  name: string;
  created_at: string;
}

export interface ErrorResponse {
  error: string;
  details?: string;
  timestamp: string;
}
```

### 3. lib/logger.ts

```typescript
// Centralized logging module
export function info(message: string, tag?: string, data?: unknown): void;
export function error(message: string, tag?: string, error?: unknown): void;
export function debug(message: string, tag?: string, data?: unknown): void;
```

### 4. lib/utils.ts

```typescript
// CORS headers
export const corsHeaders = {...};

// Error response generator
export function createErrorResponse(error: Error | string): Response;

// Validate credentials
export function validateCredentials(): { openAIApiKey: string };
```

### 5. lib/file-service.ts

```typescript
// File upload to OpenAI
export async function uploadFile(
  file: File,
  purpose: string
): Promise<FileResponse>;

// Upload text content as file
export async function uploadTextAsFile(
  content: string,
  filename: string
): Promise<FileResponse>;

// Delete file from OpenAI
export async function deleteFile(
  fileId: string
): Promise<{ deleted: boolean; id: string }>;

// List files from OpenAI
export async function listFiles(
  purpose?: string
): Promise<{ data: FileResponse[] }>;
```

### 6. lib/vector-store-service.ts

```typescript
// Create or get vector store
export async function getOrCreateVectorStore(
  name: string
): Promise<VectorStoreResponse>;

// Attach file to vector store
export async function attachFileToVectorStore(
  vectorStoreId: string,
  fileId: string
): Promise<any>;

// List files in vector store
export async function listFilesInVectorStore(
  vectorStoreId: string
): Promise<any>;

// Agent-specific vector store functions (for future implementation)
export async function getOrCreateAgentVectorStore(
  agentId: string,
  organizationId: string
): Promise<VectorStoreResponse>;
```

### 7. lib/openai-service.ts

```typescript
// OpenAI API client for file operations
export async function callOpenAIFileAPI(
  endpoint: string,
  method: string,
  options?: any
): Promise<any>;

// OpenAI API client for vector store operations
export async function callOpenAIVectorStoreAPI(
  endpoint: string,
  method: string,
  options?: any
): Promise<any>;
```

## Implementation Steps

1. **Setup Project Structure**

   - Create the folder structure and empty files
   - Set up deno.json and config.toml

2. **Implement Type System**

   - Create comprehensive TypeScript interfaces
   - Define request and response types

3. **Extract Core Functions**

   - Move file handling logic to file-service.ts
   - Move vector store logic to vector-store-service.ts
   - Create OpenAI API utilities in openai-service.ts

4. **Implement Logging**

   - Create standardized logging functions
   - Add appropriate log points for operations and errors

5. **Refactor Main Handler**

   - Simplify index.ts to route requests
   - Use extracted modules
   - Improve error handling

6. **Test Refactored Implementation**
   - Test each action separately
   - Verify backward compatibility

## Future Extensions

Once the refactoring is complete, the following agent-specific features will be easier to implement:

1. **Agent-Specific File Uploads**

```typescript
// This will be added to vector-store-service.ts
export async function uploadFileForAgent(
  file: File,
  agentId: string,
  organizationId: string
): Promise<FileResponse>;
```

2. **Agent Vector Store Management**

```typescript
// This will be added to vector-store-service.ts
export async function getAgentVectorStore(
  agentId: string,
  organizationId: string
): Promise<VectorStoreResponse>;
```

## Benefits of Refactoring

1. **Maintainability**: Smaller, focused modules are easier to understand and maintain
2. **Extensibility**: New features can be added without modifying existing code
3. **Testability**: Isolated functions are easier to test
4. **Reliability**: Centralized error handling and logging improve debugging
5. **Readability**: Clear separation of concerns makes the code more readable
6. **Future-Proofing**: The refactored code will be ready for agent-specific file handling

## Code Samples

### Example: Refactored index.ts

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, validateCredentials, createErrorResponse } from "@/utils.ts";
import * as logger from "@/logger.ts";
import * as fileService from "@/file-service.ts";
import * as vectorStoreService from "@/vector-store-service.ts";
import { FileUploadRequest, VectorStoreRequest, TextUploadRequest, FileDeleteRequest } from "@/types.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate credentials
    const { openAIApiKey } = validateCredentials();

    // File upload (multipart/form-data)
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      return await handleFileUpload(req, openAIApiKey);
    }

    // JSON requests for other operations
    const body = await req.json();
    const { action } = body;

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
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
    }
  } catch (error) {
    logger.error("Error in file-service:", "GENERAL", error);
    return createErrorResponse(error);
  }
});

// Handler functions for each action type
async function handleFileUpload(req, apiKey) {...}
async function handleCreateVectorStore(body, apiKey) {...}
async function handleAttachFile(body, apiKey) {...}
async function handleUploadTextAsFile(body, apiKey) {...}
async function handleDeleteFile(body, apiKey) {...}
async function handleListFiles(body, apiKey) {...}
async function handleListFilesInVectorStore(body, apiKey) {...}
```

## Considerations

- **Performance**: Keep an eye on bundle size during refactoring
- **Compatibility**: Ensure all existing functionality continues to work
- **Error Handling**: Improve error messages and recovery strategies
- **Logging**: Add detailed logs for better debugging
- **Documentation**: Add clear JSDoc comments to functions

The refactoring will give us a clean, modular foundation for implementing agent-specific file handling while maintaining compatibility with existing code.
