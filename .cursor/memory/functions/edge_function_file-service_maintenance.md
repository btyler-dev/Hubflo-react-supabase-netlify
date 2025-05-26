# Edge Function: file-service Maintenance

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

The `file-service` edge function handles file uploads and vector store operations for OpenAI integration. It's a critical component for the knowledge management system, supporting file uploads, vector store creation, and file attachment operations.

## Function Structure

**Location**: `supabase/functions/file-service/`
**Architecture**: Modular structure with separate lib files
**Purpose**: OpenAI file and vector store management

### New Modular Architecture (Post-Main Merge)

**Main Files**:

- `index.ts`: Main entry point and request routing (~60 lines)
- `config.toml`: Function configuration
- `deno.json`: Deno configuration and import map

**Library Modules** (`lib/` directory):

- `openai-service.ts`: OpenAI API interaction layer (250 lines)
- `vector-store-service.ts`: Vector store management (228 lines)
- `file-service.ts`: File upload and management (311 lines)
- `types.ts`: TypeScript type definitions (108 lines)
- `utils.ts`: Utility functions and CORS headers (63 lines)
- `logger.ts`: Structured logging system (74 lines)

## Key Functionality

### 1. File Upload Operations

- **Multipart file uploads** to OpenAI Files API
- **Text-to-file conversion** for snippet uploads
- **Source type tracking** for uploaded files
- **Purpose specification** (assistants, fine-tune, etc.)
- **Agent-specific file management** with automatic vector store attachment

### 2. Vector Store Operations

- **Vector store creation** with duplicate checking
- **File attachment** to vector stores
- **Vector store listing** and management
- **Organization-based vector store mapping**
- **Agent-specific vector stores** for isolated file management

### 3. File Management

- **File deletion** with graceful 404 handling
- **File existence checking** before operations
- **File listing** with purpose filtering
- **Vector store file listing**
- **Agent file listing** and transfer capabilities

## Recent Critical Fix (2025-01-27)

### Problem: "Body already consumed" Error in Modular Structure

**Issue**: After merging main branch, the new modular structure still contained the same HTTP response body double consumption pattern in the `openai-service.ts` file.

**Root Cause**: Three API functions (`callOpenAIFileAPI`, `callOpenAIVectorStoreAPI`, `callOpenAIVectorStoreFileAPI`) were attempting to read response bodies twice:

1. First as JSON with `response.json()`
2. Then as text with `response.text()` for error logging

### Solution Applied to Modular Structure

**Fixed Locations in `lib/openai-service.ts`**:

1. **callOpenAIFileAPI** (lines 57-60)
2. **callOpenAIVectorStoreAPI** (lines 133-136)
3. **callOpenAIVectorStoreFileAPI** (lines 215-218)

**Fix Strategy**:

- Removed all attempts to read response bodies twice
- Replaced detailed error logging with simpler error messages
- Maintained error handling functionality without body re-consumption
- Applied consistent pattern across all three API functions

**Before (Problematic)**:

```typescript
try {
  errorData = await response.json();
} catch (err) {
  const rawText = await response.text(); // ❌ Second consumption - ERROR!
}
```

**After (Fixed)**:

```typescript
try {
  errorData = await response.json();
} catch (err) {
  // Don't try to read response.text() after response.json() failed - body is already consumed
  logger.error("Failed to parse error response as JSON", "API");
}
```

## Comprehensive Logging Enhancement (2025-01-27)

### Enhanced Logging System

**New Logger Functions Added to `lib/logger.ts`**:

- `logFileUpload()`: Detailed file upload information with metadata
- `logOpenAIRequest()`: Request details with redacted auth headers
- `logOpenAIResponse()`: Response details with timing and success indicators
- `logVectorStoreOperation()`: Vector store operation tracking
- `logTiming()`: Performance timing for operations
- `success()`: Success message logging with emojis

**New Log Tags**:

- `OPENAI`: OpenAI API specific operations
- `RESPONSE`: API response logging
- `REQUEST`: API request logging
- `SUCCESS`: Success operations
- `TIMING`: Performance timing information

### Detailed Logging Implementation

**File Upload Process Logging**:

```typescript
// Example log output for file upload:
[FN:file-service][UPLOAD] 🚀 Processing file upload request
[FN:file-service][UPLOAD] 📁 File upload initiated {filename: "document.pdf", size: "1024 bytes (1.00 KB)", ...}
[FN:file-service][UPLOAD] 📤 Starting file upload to OpenAI
[FN:file-service][OPENAI] 🚀 OpenAI API Request: POST https://api.openai.com/v1/files
[FN:file-service][SUCCESS] ✅ OpenAI API Response: 200 OK
[FN:file-service][SUCCESS] ✅ File operation completed: document.pdf
[FN:file-service][TIMING] ⏱️ File upload to OpenAI completed in 1250ms
[FN:file-service][SUCCESS] 🎉 File upload process completed successfully
```

**Vector Store Operation Logging**:

```typescript
// Example log output for vector store operations:
[FN:file-service][VECTOR] 🔍 Checking for existing vector store: agent-files-123
[FN:file-service][VECTOR] 🔗 Attaching file to vector store
[FN:file-service][SUCCESS] ✅ Vector store operation completed
[FN:file-service][TIMING] ⏱️ Vector store attachment completed in 800ms
```

### Enhanced Error Tracking

**Comprehensive Error Information**:

- Request/response timing even for failed operations
- Structured error data with context
- Operation-specific error categorization
- Detailed API error responses from OpenAI

**Error Log Example**:

```typescript
[FN:file-service][OPENAI][ERROR] ❌ OpenAI Files API error: 400
[FN:file-service][TIMING] ⏱️ Failed file upload process completed in 500ms
[FN:file-service][UPLOAD][ERROR] ❌ Error processing file upload: {error details}
```

### Performance Monitoring

**Timing Tracking**:

- Individual API call timing
- Complete operation timing (end-to-end)
- Sub-operation timing (upload vs vector store attachment)
- Failed operation timing for debugging

**Performance Log Examples**:

```typescript
[FN:file-service][TIMING] ⏱️ File upload to OpenAI completed in 1250ms
[FN:file-service][TIMING] ⏱️ Vector store attachment completed in 800ms
[FN:file-service][TIMING] ⏱️ Complete file upload process completed in 2100ms
```

### Security Considerations

**Sensitive Data Protection**:

- Authorization headers are redacted in logs: `Authorization: "[REDACTED]"`
- File content is not logged, only metadata
- API keys are never exposed in log output
- Personal data in filenames is preserved for debugging but can be filtered

### How to Enable Detailed Logging

**Environment Variable**:
Set `DEBUG=true` in your environment to enable detailed debug logging:

```bash
# In Supabase Edge Function environment
DEBUG=true
```

**Log Levels**:

- **Always shown**: `error()`, `critical()`, `success()`, `info()` (with specific tags)
- **Debug only**: `debug()` calls (only when DEBUG=true)
- **Timing**: Always shown for performance monitoring
- **OpenAI operations**: Always shown for API tracking

**Filtering Logs**:
Use log tags to filter specific operations:

```bash
# Filter for upload operations only
grep "\[UPLOAD\]" logs

# Filter for OpenAI API calls
grep "\[OPENAI\]" logs

# Filter for timing information
grep "\[TIMING\]" logs

# Filter for errors
grep "\[ERROR\]" logs
```

**Log Structure**:

```
[FN:file-service][TAG][LEVEL] MESSAGE {structured_data}
```

Where:

- `FN:file-service`: Function identifier
- `TAG`: Operation category (UPLOAD, VECTOR, OPENAI, etc.)
- `LEVEL`: Log level (ERROR, SUCCESS, DEBUG, etc.)
- `MESSAGE`: Human-readable message with emojis
- `structured_data`: JSON object with detailed information

## Environment Dependencies

**Required Environment Variables**:

- `OPENAI_API_KEY`: OpenAI API authentication

**External APIs**:

- OpenAI Files API (`https://api.openai.com/v1/files`)
- OpenAI Vector Stores API (`https://api.openai.com/v1/vector_stores`)

## Error Handling Patterns

### Current Approach (Post-Fix)

```typescript
// CORRECT - single consumption pattern in modular structure
try {
  const data = await response.json();
  // Handle success
} catch (jsonError) {
  logger.error("Failed to parse error response as JSON", "API");
  throw new Error(`API error: ${response.status} - Response parse failed`);
}
```

### Structured Logging

- Uses dedicated `logger.ts` module for consistent logging
- Categorized logging with context (API, UPLOAD, VECTOR, etc.)
- Debug, info, error levels with structured data

### Graceful 404 Handling

- File deletion operations handle 404 errors as success cases
- Assumes files may have been previously deleted
- Returns success response with appropriate messaging

## Integration Points

### Knowledge Management System

- Used by `fileService.ts` for file operations
- Supports consolidated snippet uploads as JSON files
- Handles organization-based vector store mapping

### Agent-Specific Features (New)

- **Agent file isolation**: Each agent can have its own vector store
- **Automatic attachment**: Files uploaded with agent_id automatically attach to agent's vector store
- **File transfer**: Ability to transfer files between agents
- **Agent file listing**: List files specific to an agent

### Vector Store Integration

- Creates one vector store per organization (general)
- Creates agent-specific vector stores when needed
- Attaches multiple files to appropriate vector stores
- Supports file existence checking before operations

## Performance Considerations

### Modular Architecture Benefits

- **Separation of concerns**: Each module has a specific responsibility
- **Code reusability**: Shared utilities and types across modules
- **Maintainability**: Easier to locate and fix issues
- **Testing**: Individual modules can be tested in isolation

### File Upload Optimization

- Direct streaming to OpenAI (no local storage)
- Supports large file uploads via multipart/form-data
- Minimal memory footprint for file processing

### Error Recovery

- Continues operations even if preliminary checks fail
- Graceful degradation for network issues
- Comprehensive structured logging for debugging

## Known Constraints

### OpenAI API Limitations

- File size limits imposed by OpenAI
- Rate limiting on API calls
- Vector store attachment limits

### Deno Runtime

- Standard library version: `@0.168.0`
- Compatible with Deno v1.45.2
- Uses Supabase Edge Runtime
- Import map configuration in `deno.json`

## Future Maintenance Notes

### When Adding New Endpoints

1. **Never read response bodies twice** - use single consumption pattern
2. **Use the modular structure** - add new functionality to appropriate lib modules
3. **Follow logging patterns** - use structured logging with appropriate context
4. **Include comprehensive error handling** without body re-consumption
5. **Test error scenarios** to ensure no body consumption issues

### Monitoring Points

- Watch for "Body already consumed" errors in logs
- Monitor OpenAI API rate limits and quotas
- Track file upload success rates
- Monitor vector store operation performance
- Track agent-specific file operations

## Related Memory Files

- `knowledge_snippets_and_vector_store.md`: Integration context
- `rag_integration_supabase.md`: Implementation examples
- `edge_function_file_service_agent_specific_features.md`: Agent-specific functionality
- `edge_function_file_service_refactor_plan.md`: Refactoring documentation
