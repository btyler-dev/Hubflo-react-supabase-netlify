# Knowledge Snippets and Vector Store Integration

**Created:** 2025-04-29
**Last Updated:** 2024-12-XX

## Overview

This document captures the implementation details and key decisions related to the knowledge management system, specifically focusing on snippets, files, and their integration with OpenAI's vector store for AI search capabilities.

## Key Components

### 1. Knowledge Items Database Structure

- **Table**: `knowledge_items`
- **Key Fields**:
  - `id`: UUID, primary key
  - `organization_id`: UUID, foreign key to organizations
  - `agent_id`: UUID, optional foreign key for agent-specific items
  - `title`: Text, required
  - `type`: Text, differentiates between "snippet", "file", and "link"
  - `content`: Text, stores the actual content for snippets
  - `file_path`, `file_name`, `file_type`, `file_size`: For file-type items
  - `url`: For link-type items
  - `ai_processed`: Boolean flag indicating whether the item has been synced to the vector store
  - `ai_file_id`: Text field storing the OpenAI file ID after successful sync

### 2. AI Processing Status Tracking

#### Purpose of `ai_processed` Field

The `ai_processed` field serves as a **critical status indicator** for the knowledge management system:

- **`false`**: Item exists in database but is NOT searchable by AI agents
- **`true`**: Item has been successfully uploaded to OpenAI's vector store and IS searchable by AI agents

#### Why This Two-Stage Process is Necessary

1. **Reliability**: Knowledge items are first saved to ensure data persistence
2. **Error Handling**: If AI processing fails, the item still exists for retry
3. **User Feedback**: UI can show sync status with visual indicators
4. **Retry Mechanism**: Failed items can be identified and reprocessed

#### Processing Flow

1. **Initial Save**: Knowledge item created with `ai_processed=false`
2. **AI Processing**: Content uploaded to OpenAI and attached to vector store
3. **Success Update**: Database updated with `ai_processed=true` and `ai_file_id` set
4. **Error Handling**: Failed items remain `ai_processed=false` with retry option

### 3. Vector Store Integration

#### Vector Store Mapping

- **Table**: `vector_store_mappings` (currently has constraint issues)
- **Organization Stores**: One vector store per organization for shared knowledge
- **Agent Stores**: Separate vector stores for agent-specific knowledge
- **Naming Convention**:
  - Organization: `org-files-{organizationId}`
  - Agent: `agent-files-{agentId}`

#### Current Database Issues

- ⚠️ `vector_store_mappings` table has conflicting unique constraints
- ⚠️ Database inserts temporarily disabled in Edge Function
- ⚠️ Vector store operations work but aren't tracked in database

### 4. File Service Implementation

- **Location**: `src/services/fileService.ts`
- **Edge Function**: `supabase/functions/file-service/index.ts` (consolidated single file)
- **Core Functions**:
  - `uploadFile`: Uploads files to OpenAI via Edge Function
  - `uploadTextContent`: Converts text snippets to files for OpenAI
  - `getOrCreateVectorStore`: Creates or retrieves organization vector store
  - `getOrCreateAgentVectorStore`: Creates or retrieves agent-specific vector store
  - `attachFileToVectorStore`: Links files to vector stores
  - `updateOrganizationSnippets`: Consolidated approach for snippet management
  - `deleteFile`: Removes files from OpenAI with improved error handling

### 5. UI Components

#### File Management

- **AddFileForm**: Form for uploading PDF files
  - Agent-specific vs organization-wide toggle
  - Auto-syncs newly uploaded files to AI
  - Shows retry button for failed AI processing
  - Updates `ai_processed` status after successful upload

#### Snippet Management

- **KnowledgeSnippetsTab**: Main component for managing text snippets
  - Displays synced/unsynced status based on `ai_processed` field
  - Provides manual sync functionality
  - Shows visual indicators for unsynced items
- **AddSnippetForm**: Form for creating new text snippets
  - Option to make snippets searchable by AI
  - Auto-syncs newly created snippets
  - Error handling with retry mechanism
- **EditSnippetForm**: Form for editing existing snippets
  - Handles reprocessing of snippets for AI search
  - Triggers consolidated file update on edit

#### Agent Knowledge Management

- **AgentKnowledgeTab**: Agent-specific knowledge management
  - Located in agent detail page between Skills and Rules tabs
  - Automatically sets agent context for uploads
  - Manages agent-specific files, snippets, and links

## Implementation Details

### Current AI Processing Implementation

#### File Upload Process (AddFileForm.tsx)

```typescript
// 1. Save to database first
const result = await createItem({
  title: values.title || file.name,
  // ... other fields
  agent_id: finalAgentId, // null for org-wide, agentId for agent-specific
});

// 2. Process for AI (should update ai_processed=true)
const aiResult = await processFileForAI(
  file,
  result.id,
  filePath,
  title,
  description
);

// 3. Update database with AI processing status
if (aiResult.success && aiResult.uploadResult) {
  await supabase
    .from("knowledge_items")
    .update({
      ai_processed: true,
      ai_file_id: aiResult.uploadResult.id,
    })
    .eq("id", result.id);
}
```

#### Current Issues with AI Processing

- ✅ File upload to OpenAI working correctly
- ✅ Vector store creation and attachment working
- ✅ Success logging shows "File successfully added to vector store"
- ⚠️ **ISSUE**: `ai_processed` field may not be getting updated to `true`
- ⚠️ **ISSUE**: Database update logic exists but may have bugs in return structure
- ⚠️ **ISSUE**: Need to verify the `processFileForAI` return format matches expectations

### Consolidated Snippets Approach

#### Previous Method (Deprecated)

- Each snippet was uploaded as an individual file to OpenAI
- Led to file proliferation and slower processing
- Each snippet edit required individual file management

#### Current Consolidated Approach

- All snippets for an organization are combined into a single JSON file
- Format: `org_{organization_id}_snippets_{timestamp}.json`
- Contains metadata and an array of all organization snippets
- Single vector store attachment for all snippets
- All snippets share the same `ai_file_id`

#### Edit Process

1. When a snippet is edited, `updateOrganizationSnippets()` is called
2. Existing files are deleted from OpenAI (`deleteExistingFiles = true`)
3. A new consolidated JSON is created with all snippets (including the edited one)
4. This is uploaded and attached to the vector store
5. All snippets in the database are updated to point to the new file ID

### Agent-Specific vs Organization-Wide Knowledge

#### Organization-Wide Knowledge

- Accessible to all agents in the organization
- Stored in organization vector store
- `agent_id` field is `null` in database
- Vector store name: `org-files-{organizationId}`

#### Agent-Specific Knowledge

- Only accessible to the specific agent
- Stored in agent-specific vector store
- `agent_id` field set to specific agent ID
- Vector store name: `agent-files-{agentId}`
- UI automatically sets agent context when uploading from agent detail page

## Technical Challenges and Solutions

### 1. "Body already consumed" Error (RESOLVED)

- **Problem**: HTTP response bodies being read twice in Edge Function
- **Solution**: Always read body once as text, then parse JSON with try/catch
- **Status**: ✅ Fixed in consolidated file-service implementation

### 2. 403 Error Handling (RESOLVED)

- **Problem**: OpenAI API key lacks vector store listing permissions
- **Solution**: Graceful handling of 403 errors, continue without listing
- **Status**: ✅ Implemented graceful degradation

### 3. Database Constraint Issues (ONGOING)

- **Problem**: `vector_store_mappings` table has conflicting unique constraints
- **Current Solution**: Database inserts temporarily disabled
- **Status**: ⚠️ Needs database schema fix

### 4. AI Processing Status Updates (NEEDS INVESTIGATION)

- **Problem**: `ai_processed` field may not be updating correctly after successful processing
- **Symptoms**: Logs show successful AI processing but field remains `false`
- **Status**: ⚠️ Needs debugging of return structure and database update logic

## Error Handling and Recovery

### Current Error Handling

- Improved file deletion with graceful 404 handling
- Added file existence checking before operations
- Enhanced logging for debugging in Edge Function
- Implemented retry mechanisms for failed operations
- Added detailed error reporting with context

### Retry Mechanisms

- **UI Retry Button**: Shows when `ai_processed=false` and `ai_file_id` is null
- **Manual Retry**: Users can retry failed AI processing
- **Automatic Retry**: Not implemented (future enhancement)

### Error Categories

1. **Network Errors**: Timeout, connection issues
2. **API Errors**: OpenAI API failures, rate limits
3. **Permission Errors**: 403 errors for restricted operations
4. **Database Errors**: Constraint violations, update failures

## Code Patterns Established

### Consistent Error Handling

- Single body consumption pattern for HTTP responses
- Graceful degradation for API limitations
- Comprehensive logging with structured data
- Timeout protection for hanging requests

### Database Update Pattern

```typescript
// Standard pattern for updating ai_processed status
const { error: updateError } = await supabase
  .from("knowledge_items")
  .update({
    ai_processed: true,
    ai_file_id: fileId,
    updated_at: new Date().toISOString(),
  })
  .eq("id", itemId);

if (updateError) {
  console.error("Failed to update AI processing status:", updateError);
  // Handle error appropriately
}
```

### Service Layer Pattern

- All OpenAI operations abstracted into `fileService.ts`
- Components never make direct API calls
- Consistent return format: `{ success: boolean, data?: any, error?: string }`

## Future Considerations

### Immediate Priorities

1. **Fix AI Processing Status Updates**: Debug why `ai_processed` isn't being set to `true`
2. **Database Constraints**: Fix `vector_store_mappings` table constraints
3. **Re-enable Database Tracking**: Restore vector store mapping persistence

### Medium-term Improvements

1. **Automatic Retry**: Implement automatic retry for transient failures
2. **Better Error Categorization**: Distinguish permanent vs temporary errors
3. **Performance Optimization**: Implement caching for vector store IDs
4. **Batch Operations**: Support multiple file uploads

### Long-term Enhancements

1. **Versioning**: Consider version control for knowledge snippets
2. **Differential Updates**: Implement partial updates to avoid full regeneration
3. **Change Tracking**: Add ability to track changes to snippets over time
4. **Analytics**: Track usage patterns and success rates

## Related Components

### RAG Integration

- **Chat Agents**: Use vector stores for Retrieval Augmented Generation
- **Search Functionality**: Semantic search capabilities in chat interface
- **Context Retrieval**: Automatic knowledge retrieval during conversations

### Database Schema

- **`knowledge_items`**: Main knowledge storage with AI processing status
- **`vector_store_mappings`**: Vector store ID mapping (needs constraint fixes)
- **`agents`**: Agent definitions that can have specific knowledge
- **`organizations`**: Organization-level knowledge containers

### API Integration

- **OpenAI Files API**: File upload and management
- **OpenAI Vector Stores API**: Vector store creation and file attachment
- **OpenAI Assistants API**: AI agent functionality with file search

## Monitoring and Debugging

### Key Metrics to Track

- AI processing success rate (`ai_processed=true` vs total items)
- File upload success rate
- Vector store operation performance
- Error rates by category

### Debug Information

- Edge Function logs show detailed operation flow
- Client-side logs show service call results
- Database queries can check `ai_processed` status
- OpenAI dashboard shows file and vector store usage

### Common Debug Queries

```sql
-- Check AI processing status
SELECT type, ai_processed, COUNT(*)
FROM knowledge_items
WHERE organization_id = 'org-id'
GROUP BY type, ai_processed;

-- Find failed AI processing items
SELECT id, title, type, created_at
FROM knowledge_items
WHERE ai_processed = false
AND created_at > NOW() - INTERVAL '1 day';
```
