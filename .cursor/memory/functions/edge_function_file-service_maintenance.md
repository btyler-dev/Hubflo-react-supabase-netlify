# Edge Function: file-service Maintenance

**Created:** 2024-12-XX
**Last Updated:** 2024-12-XX

## Overview

The `file-service` Edge Function handles file uploads to OpenAI and vector store operations for the knowledge management system. This function has undergone significant evolution from a modular architecture to a consolidated single-file implementation for easier debugging and maintenance.

## Current Architecture

### Consolidated Single-File Structure

- **Location**: `supabase/functions/file-service/index.ts`
- **Size**: ~1,564 lines, ~40KB
- **Architecture**: All functionality consolidated into one file for easier debugging

### Previous Modular Structure (Backed up)

- **Backup Location**: `supabase/functions/file-service/index-old.ts` and `lib-old/`
- **Components**:
  - `lib/openai-service.ts`: OpenAI API layer
  - `lib/vector-store-service.ts`: Vector store management
  - `lib/file-service.ts`: File operations
  - `lib/types.ts`: TypeScript definitions
  - `lib/utils.ts`: Utilities
  - `lib/logger.ts`: Logging system

## Key Functionality

### 1. File Upload Operations

- **Endpoint**: `POST /functions/v1/file-service` (multipart/form-data)
- **Purpose**: Upload files to OpenAI with `purpose="assistants"`
- **Supported**: PDF files up to 20MB
- **Returns**: OpenAI file ID for vector store attachment

### 2. Vector Store Operations

- **Organization Vector Stores**: `org-files-{organizationId}`
- **Agent Vector Stores**: `agent-files-{agentId}`
- **Operations**: Create, attach files, list files

### 3. JSON Request Operations

- **Actions Supported**:
  - `createVectorStore`: Organization-level vector store
  - `createAgentVectorStore`: Agent-specific vector store
  - `attachFile`: Attach file to vector store
  - `deleteFile`: Remove file from OpenAI
  - `listFiles`: List all files
  - `listFilesInVectorStore`: List files in specific vector store

## Critical Fixes Applied

### 1. "Body already consumed" Error Fix

**Problem**: HTTP response bodies were being read twice (`.json()` then `.text()`)
**Solution**: Always read body once as text, then parse JSON with try/catch
**Locations Fixed**:

- `callOpenAIFileAPI()`: File operations
- `callOpenAIVectorStoreAPI()`: Vector store operations
- `callOpenAIVectorStoreFileAPI()`: Vector store file operations

**Implementation Pattern**:

```typescript
const res = await fetch(url, options);
const raw = await res.text(); // Read once as text
let data: any;
try {
  data = JSON.parse(raw);
} catch {
  data = { raw };
}
```

### 2. 403 Error Handling

**Problem**: OpenAI API key lacks vector store listing permissions
**Solution**: Graceful handling of 403 errors in `listFilesInVectorStore`

- Returns empty results instead of throwing errors
- Allows core workflow to continue without listing functionality

### 3. Request Timeout Protection

**Problem**: Hanging requests causing UI freezes
**Solution**: 30-second timeout using `AbortController` on all OpenAI API calls

### 4. Database Integration Issues

**Problem**: Incorrect table names and constraints in vector store mapping
**Solution**: Temporarily disabled database inserts until constraints are fixed

- Code commented out in `getOrCreateVectorStore` functions
- Vector store operations work without database tracking

## OpenAI Workflow Implementation

### File Upload Process

1. **Upload File**: POST to OpenAI Files API with `purpose="assistants"`
2. **Create/Get Vector Store**: Organization or agent-specific
3. **Attach to Vector Store**: Use file_batches endpoint for proper attachment
4. **Poll Status**: Monitor batch status until `completed`
5. **Update Database**: Mark `ai_processed=true` and set `ai_file_id`

### Batch Attachment Workflow

```typescript
// Create file batch for attachment
const batchResponse = await callOpenAIVectorStoreFileAPI(
  vectorStoreId,
  "/file_batches",
  "POST",
  apiKey,
  { body: { file_ids: [fileId] } }
);

// Poll until completed
while (batch.status === "in_progress") {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  batch = await pollFileBatchStatus(vectorStoreId, batch.id, apiKey);
}
```

## AI Processing Status Tracking

### Database Fields

- **`ai_processed`**: Boolean flag indicating successful AI processing
- **`ai_file_id`**: OpenAI file ID after successful upload

### Processing Flow

1. **Initial Save**: Knowledge item saved with `ai_processed=false`
2. **AI Processing**: File uploaded to OpenAI and attached to vector store
3. **Success Update**: Database updated with `ai_processed=true` and `ai_file_id`
4. **Error Handling**: Failed items remain `ai_processed=false` for retry

### Current Implementation Status

- ✅ File upload to OpenAI working
- ✅ Vector store creation working
- ✅ File attachment working
- ✅ Success logging implemented
- ⚠️ Database update logic exists but may have bugs
- ⚠️ Need to verify `ai_processed` field updates are working correctly

## Logging System

### Enhanced Logging Features

- **Request/Response Logging**: Detailed API call tracking
- **Timing Metrics**: Performance monitoring for all operations
- **Error Context**: Comprehensive error information
- **Step-by-Step Tracking**: File upload pipeline visibility

### Log Prefixes

- `[FN:file-service]`: General function logs
- `[FN:file-service][OPENAI]`: OpenAI API operations
- `[FN:file-service][VECTOR]`: Vector store operations
- `[FN:file-service][ERROR]`: Error conditions

## Configuration Files

### `config.toml`

```toml
[env]
OPENAI_API_KEY = "required"
```

### `deno.json`

```json
{
  "imports": {
    "https://deno.land/std@0.168.0/": "https://deno.land/std@0.168.0/"
  }
}
```

## Known Issues and Limitations

### 1. Database Constraints

- `vector_store_mappings` table has conflicting unique constraints
- Database inserts temporarily disabled
- Need to fix constraints before re-enabling database tracking

### 2. OpenAI API Limitations

- Vector store listing requires special permissions (causes 403 errors)
- File listing works but vector store listing may fail
- Graceful degradation implemented

### 3. Error Recovery

- Failed AI processing items need manual retry mechanism
- No automatic retry for failed uploads
- UI shows retry button for failed items

## Future Improvements

### 1. Database Integration

- Fix `vector_store_mappings` table constraints
- Re-enable database tracking of vector stores
- Implement proper conflict resolution

### 2. Error Handling

- Implement automatic retry for transient failures
- Better error categorization (permanent vs temporary)
- Improved user feedback for different error types

### 3. Performance

- Implement caching for vector store IDs
- Batch operations for multiple files
- Optimize polling intervals for batch status

### 4. Monitoring

- Add metrics collection for success/failure rates
- Implement alerting for high error rates
- Track API usage and costs

## Deployment Notes

### Environment Variables Required

- `OPENAI_API_KEY`: OpenAI API key with Files and Assistants permissions

### CORS Configuration

- Uses shared CORS headers from `../_shared/cors.ts`
- Handles preflight OPTIONS requests

### Memory and Performance

- Single file architecture may impact cold start times
- Consider splitting back to modules if performance becomes an issue
- Current size (~40KB) is manageable for Edge Functions

## Related Components

### Client-Side Integration

- **File Service**: `src/services/fileService.ts`
- **Add File Form**: `src/components/knowledge/forms/AddFileForm.tsx`
- **Knowledge Management**: Various knowledge components

### Database Tables

- **`knowledge_items`**: Main knowledge storage with AI processing status
- **`vector_store_mappings`**: Vector store ID mapping (currently disabled)

### Other Edge Functions

- **`chat-with-agent`**: Uses vector stores for RAG functionality
- **`_shared/cors.ts`**: Shared CORS configuration

## Recent Updates

### 2024-12-19: Phase 1 Refactoring Completed ✅

**Problem**: The `file-service` Edge Function was 1358 lines, far exceeding maintainability standards and making it difficult to debug and extend.

**Phase 1 Solution**: Successfully extracted types, utilities, and configuration into separate modules while maintaining 100% functionality.

**Results**:
- **Main file reduced**: 1358 → 1308 lines (50 lines reduced so far, with more to come)
- **Code extracted**: 789 lines properly organized across 4 modules
- **Zero breaking changes**: All functionality preserved
- **Improved maintainability**: Clear separation of concerns

**Modules Created**:

1. **`lib/types.ts`** (203 lines): All TypeScript interfaces and types
   - Request/response interfaces for all actions
   - OpenAI API types
   - Database types
   - Utility types

2. **`lib/utils.ts`** (222 lines): All utility functions and response helpers  
   - Response creation utilities (`createSuccessResponse`, `createErrorResponse`)
   - Validation functions (`validateCredentials`, `validateRequiredFields`)
   - Logging utilities (`logFileInfo`)
   - Vector store naming utilities
   - Error handling helpers

3. **`lib/config.ts`** (217 lines): All constants and configuration
   - OpenAI API configuration (URLs, timeouts, headers)
   - Vector store configuration (naming patterns, polling)
   - File upload configuration (size limits, supported types)
   - Database configuration (table names, field names)
   - Error/success messages
   - Environment variable names

4. **`lib/linkProcessor.ts`** (147 lines): Link processing functionality (already existed)

**Benefits Achieved**:
- **Type Safety**: All interfaces properly defined and imported
- **Consistency**: Standardized response formats and error handling
- **Configuration Management**: All hardcoded values centralized
- **Code Reuse**: Utilities can be shared across action handlers
- **Easier Testing**: Individual modules can be tested in isolation
- **Better IDE Support**: Proper imports and type checking

**Actions Updated in Phase 1** (using extracted utilities):
- File upload (multipart/form-data) handling
- `createVectorStore` action
- `createAgentVectorStore` action  
- `attachFile` action

**Next Steps**: Continue Phase 2 to extract remaining action handlers and further reduce main file size.

### 2024-12-XX: Refactored Duplicated API Logic

**Problem**: The three OpenAI API functions (`callOpenAIFileAPI`, `callOpenAIVectorStoreAPI`, `callOpenAIVectorStoreFileAPI`) contained duplicated timeout and fetch logic, leading to maintenance issues and potential inconsistencies.

**Solution**: Extracted the common timeout, fetch, and response handling logic into a shared utility function `makeOpenAIRequest()`.

**Changes Made**:

1. **Created Shared Utility Function**: `makeOpenAIRequest()`

   - Handles timeout logic with 30-second AbortController
   - Manages fetch request with proper error handling
   - Processes response with consistent error parsing
   - Supports custom success logging callbacks
   - Centralizes all common API request patterns

2. **Refactored All Three API Functions**:

   - `callOpenAIFileAPI`: Now uses shared utility with file-specific headers and logging
   - `callOpenAIVectorStoreAPI`: Uses shared utility with vector store headers and logging
   - `callOpenAIVectorStoreFileAPI`: Uses shared utility with vector store file headers and logging

3. **Benefits Achieved**:

   - **Reduced Code Duplication**: ~200 lines of duplicated code eliminated
   - **Centralized Timeout Logic**: All API calls use consistent 30-second timeout
   - **Unified Error Handling**: Consistent error parsing and messaging across all APIs
   - **Easier Maintenance**: Changes to timeout or error handling only need to be made in one place
   - **Type Safety**: Proper TypeScript error handling with unknown type guards

4. **Function Signatures Preserved**: All public API functions maintain their original signatures for backward compatibility

**Code Structure**:

```typescript
// Shared utility (private)
async function makeOpenAIRequest(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: string | FormData | undefined,
  apiContext: string,
  successLogData?: (data: any) => Record<string, any>
): Promise<any>

// Public API functions (refactored to use utility)
export async function callOpenAIFileAPI(...)
export async function callOpenAIVectorStoreAPI(...)
export async function callOpenAIVectorStoreFileAPI(...)
```

This refactoring significantly improves code maintainability while preserving all existing functionality and logging capabilities.
