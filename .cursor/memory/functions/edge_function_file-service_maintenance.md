# Edge Function: file-service Maintenance

**Created:** 2025-01-27
**Last Updated:** 2025-01-27

## Overview

The `file-service` edge function handles file uploads and vector store operations for OpenAI integration. It's a critical component for the knowledge management system, supporting file uploads, vector store creation, and file attachment operations.

## Function Structure

**Location**: `supabase/functions/file-service/index.ts`
**Size**: ~680 lines (single file implementation)
**Purpose**: OpenAI file and vector store management

## Key Functionality

### 1. File Upload Operations

- **Multipart file uploads** to OpenAI Files API
- **Text-to-file conversion** for snippet uploads
- **Source type tracking** for uploaded files
- **Purpose specification** (assistants, fine-tune, etc.)

### 2. Vector Store Operations

- **Vector store creation** with duplicate checking
- **File attachment** to vector stores
- **Vector store listing** and management
- **Organization-based vector store mapping**

### 3. File Management

- **File deletion** with graceful 404 handling
- **File existence checking** before operations
- **File listing** with purpose filtering
- **Vector store file listing**

## Recent Critical Fix (2025-01-27)

### Problem: "Body already consumed" Error

**Issue**: Multiple locations in the code were attempting to read the same HTTP response body twice:

1. First as JSON with `response.json()`
2. Then as text with `response.text()` for error logging

**Root Cause**: In JavaScript/Deno, response bodies are streams that can only be consumed once.

**Error Pattern**:

```typescript
// INCORRECT - causes "Body already consumed" error
try {
  data = await response.json(); // First consumption
} catch (error) {
  const text = await response.text(); // ❌ Second consumption - ERROR!
}
```

### Solution Applied

**Fixed Locations**:

1. **Request body parsing** (lines 82-89)
2. **Vector store list response** (lines 153-159)
3. **Vector store list error handling** (lines 184-187)
4. **Create vector store error handling** (lines 222-225)
5. **Create vector store success parsing** (lines 243-250)
6. **Attach file error handling** (lines 307-310)
7. **Attach file success parsing** (lines 328-335)

**Fix Strategy**:

- Removed all attempts to read response bodies twice
- Replaced detailed error logging with simpler error messages
- Maintained error handling functionality without body re-consumption

**Safe Patterns Preserved**:

- File deletion logic (lines 466, 502, 521) - correctly uses only `.text()` for error responses
- Success responses that only call `.json()` once

## Environment Dependencies

**Required Environment Variables**:

- `OPENAI_API_KEY`: OpenAI API authentication

**External APIs**:

- OpenAI Files API (`https://api.openai.com/v1/files`)
- OpenAI Vector Stores API (`https://api.openai.com/v1/vector_stores`)

## Error Handling Patterns

### Current Approach (Post-Fix)

```typescript
// CORRECT - single consumption pattern
try {
  const data = await response.json();
  // Handle success
} catch (jsonError) {
  console.error("Could not parse response as JSON:", jsonError);
  throw new Error(`API error: ${response.status} - Response parse failed`);
}
```

### Graceful 404 Handling

- File deletion operations handle 404 errors as success cases
- Assumes files may have been previously deleted
- Returns success response with appropriate messaging

## Integration Points

### Knowledge Management System

- Used by `fileService.ts` for file operations
- Supports consolidated snippet uploads as JSON files
- Handles organization-based vector store mapping

### Vector Store Integration

- Creates one vector store per organization
- Attaches multiple files to organization vector stores
- Supports file existence checking before operations

## Performance Considerations

### File Upload Optimization

- Direct streaming to OpenAI (no local storage)
- Supports large file uploads via multipart/form-data
- Minimal memory footprint for file processing

### Error Recovery

- Continues operations even if preliminary checks fail
- Graceful degradation for network issues
- Comprehensive logging for debugging

## Known Constraints

### OpenAI API Limitations

- File size limits imposed by OpenAI
- Rate limiting on API calls
- Vector store attachment limits

### Deno Runtime

- Standard library version: `@0.168.0`
- Compatible with Deno v1.45.2
- Uses Supabase Edge Runtime

## Future Maintenance Notes

### When Adding New Endpoints

1. **Never read response bodies twice** - use single consumption pattern
2. **Handle both JSON and non-JSON responses** appropriately
3. **Include comprehensive error logging** without body re-consumption
4. **Test error scenarios** to ensure no body consumption issues

### Monitoring Points

- Watch for "Body already consumed" errors in logs
- Monitor OpenAI API rate limits and quotas
- Track file upload success rates
- Monitor vector store operation performance

## Related Memory Files

- `knowledge_snippets_and_vector_store.md`: Integration context
- `rag_integration_supabase.md`: Implementation examples
