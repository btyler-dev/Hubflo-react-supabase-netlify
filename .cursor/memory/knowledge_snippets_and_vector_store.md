# Knowledge Snippets and Vector Store Integration

**Created:** 2025-04-29
**Last Updated:** 2025-05-10

## Overview

This document captures the implementation details and key decisions related to the knowledge management system, specifically focusing on snippets, files, and their integration with OpenAI's vector store for AI search capabilities.

## Key Components

### 1. Knowledge Items Database Structure

- **Table**: `knowledge_items`
- **Key Fields**:
  - `id`: UUID, primary key
  - `organization_id`: UUID, foreign key to organizations
  - `title`: Text, required
  - `type`: Text, differentiates between "snippet" and "file"
  - `content`: Text, stores the actual content for snippets
  - `file_path`, `file_name`, `file_type`, `file_size`: For file-type items
  - `ai_processed`: Boolean flag indicating whether the item has been synced to the vector store
  - `ai_file_id`: Text field storing the OpenAI file ID after successful sync

### 2. Vector Store Integration

- **Vector Store ID Mapping**:
  - Stored in `vector_store_mappings` table
  - Maps each organization to its OpenAI vector store ID
  - One vector store per organization for all knowledge items

### 3. File Service Implementation

- Location: `src/services/fileService.ts`
- Core functions:
  - `uploadFile`: Uploads files to OpenAI via an Edge Function
  - `uploadTextContent`: Converts text snippets to files for OpenAI
  - `getOrCreateVectorStore`: Creates or retrieves the vector store for an organization
  - `attachFileToVectorStore`: Links files to the vector store
  - `updateOrganizationSnippets`: New consolidated approach for snippet management
  - `deleteFile`: Removes files from OpenAI with improved error handling

### 4. UI Components

- **KnowledgeSnippetsTab**: Main component for managing text snippets
  - Displays synced/unsynced status
  - Provides manual sync functionality
  - Shows visual indicators for unsynced items
- **AddSnippetForm**: Form for creating new text snippets
  - Option to make snippets searchable by AI
  - Auto-syncs newly created snippets
  - Error handling with retry mechanism
- **EditSnippetForm**: Form for editing existing snippets
  - Handles reprocessing of snippets for AI search
  - Triggers consolidated file update on edit
- **AddFileForm**: Form for uploading files (PDF)
  - Similar AI processing capabilities as snippets
  - Stores files in Supabase Storage
  - Processes files for AI search
- **KnowledgeFilesTab**: Component for file management (now accessible in UI)

## Implementation Details

### Consolidated Snippets Approach

1. **Previous Method (Deprecated)**:

   - Each snippet was uploaded as an individual file to OpenAI
   - This led to file proliferation and slower processing
   - Each snippet edit required individual file management

2. **New Consolidated Approach**:

   - All snippets for an organization are combined into a single JSON file
   - Format: `org_{organization_id}_snippets_{timestamp}.json`
   - Contains metadata and an array of all organization snippets
   - Single vector store attachment for all snippets
   - All snippets share the same `ai_file_id`

3. **Edit Process**:
   - When a snippet is edited, `updateOrganizationSnippets()` is called
   - Existing files are deleted from OpenAI (`deleteExistingFiles = true`)
   - A new consolidated JSON is created with all snippets (including the edited one)
   - This is uploaded and attached to the vector store
   - All snippets in the database are updated to point to the new file ID

### Snippet Sync Process

1. Fetch all snippets for the organization
2. Delete existing files if specified (usually true for edits)
3. Create a single JSON file with all organization snippets
4. Upload the JSON file to OpenAI using the Edge Function
5. Get or create a vector store for the organization
6. Attach the file to the vector store
7. Update all snippets' `ai_processed` flag to `true` and set `ai_file_id` to the new file ID

### Error Handling and Recovery

- Improved file deletion with graceful 404 handling
- Added file existence checking before operations
- Enhanced logging for debugging
- Implemented retry mechanisms for failed operations
- Added detailed error reporting in Edge Function

### File Management Edge Function

- Enhanced `file-service` Edge Function with improved error handling
- Added detailed logging for debugging purposes
- Implemented graceful handling of missing files during deletion
- Added diagnostic endpoints for file checks

## Technical Challenges Resolved

1. **File Proliferation**: Replaced individual snippet files with a consolidated organization file
2. **Edit Synchronization**: Ensured edits propagate to AI search by regenerating the entire snippet collection
3. **Error Handling**: Improved handling of 404 errors when deleting files
4. **UI Accessibility**: Added Files tab to Knowledge Base UI for access to file management
5. **Organization-wide Updates**: Implemented efficient organization-wide snippet updates

## Code Patterns Established

- Consolidated resource management for OpenAI files
- Batch processing for related resources
- Graceful error handling with fallbacks
- Comprehensive logging for debugging
- Efficient update patterns for related items

## Future Considerations

1. **Versioning**: Consider version control for knowledge snippets
2. **Differential Updates**: Implement partial updates to avoid full regeneration
3. **Caching**: Add caching layer to reduce API calls
4. **Backup Mechanism**: Implement backup for knowledge items before bulk operations
5. **Change Tracking**: Add ability to track changes to snippets over time

## Related Components

- **RAG Integration**: Retrieval Augmented Generation for AI agent conversations
- **Chat Agent Integration**: Utilizing knowledge items in agent conversations
- **Vector Search**: Semantic search capabilities in the chat interface

## API Format Compatibility

- Ensure compatibility with OpenAI API format changes
- Monitor for deprecation notices in API endpoints
- Maintain adaptability to input/output structure changes
