# Knowledge Snippets and Vector Store Integration

**Created:** 2025-04-29
**Last Updated:** 2025-04-29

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
  - `syncSnippet`: Processes a single snippet for AI search
  - `syncSnippets`: Batch processes multiple snippets for AI search

### 4. UI Components

- **KnowledgeSnippetsTab**: Main component for managing text snippets
  - Displays synced/unsynced status
  - Provides manual sync functionality
  - Shows visual indicators for unsynced items
- **AddSnippetForm**: Form for creating new text snippets
  - Option to make snippets searchable by AI
  - Auto-syncs newly created snippets
  - Error handling with retry mechanism
- **AddFileForm**: Form for uploading files (PDF)
  - Similar AI processing capabilities as snippets
  - Stores files in Supabase Storage
  - Processes files for AI search

## Implementation Details

### Snippet Sync Process

1. Create a text file from the snippet content
2. Upload the file to OpenAI using the Edge Function
3. Get or create a vector store for the organization
4. Attach the file to the vector store
5. Update the `ai_processed` flag to `true` in the database
6. Store the OpenAI file ID in `ai_file_id`

### Organization ID Handling

- The organization ID is critical for vector store mapping
- Initially, we had inconsistent access between components:
  - Some used `currentOrganization?.id`
  - Others used `organization?.id`
- Standardized to use both with fallback: `const orgId = organization?.id || currentOrganization?.id`

### Error Handling and Recovery

- Implemented visual indicators for sync status
- Added retry mechanism for failed syncs
- Created batch processing for multiple snippets
- Error alerts with detailed messages

### Database Schema Updates

- Added `ai_processed` boolean field to `knowledge_items` table
- Added `ai_file_id` text field to `knowledge_items` table
- Created `vector_store_mappings` table for organization-to-vector-store mapping

## Edge Function Integration

- Used a Supabase Edge Function (`file-service`) to handle OpenAI API calls
- Prevents exposing API keys on the client side
- Manages file uploads and vector store operations

## User Experience Improvements

- Clear visual indicators showing unsynced snippets (amber badge)
- Manual sync button for processing unsynced items
- Auto-sync for newly created snippets
- Progress indicators during sync operations
- Success/error notifications with Toast components

## Technical Challenges Resolved

1. **Organization ID Access**: Fixed inconsistent access patterns
2. **TypeScript Errors**: Corrected issues with vector_store_id property access
3. **Schema Discrepancy**: Aligned database schema with code requirements
4. **Error Handling**: Added comprehensive error handling throughout the flow
5. **Batch Processing**: Implemented efficient batch processing for multiple items

## Future Considerations

1. **Sync Status Polling**: Could implement periodic checks for sync status
2. **Background Processing**: Move sync process to background for better UX with larger files
3. **Chunk Management**: Implement text chunking for better semantic search results
4. **Metadata Enhancement**: Store more detailed metadata for improved context retention

## Related Components

- **RAG Integration**: Retrieval Augmented Generation for AI agent conversations
- **Chat Agent Integration**: Utilizing knowledge items in agent conversations
- **Vector Search**: Semantic search capabilities in the chat interface

## Code Patterns Established

- Service-based API interactions
- Consistent error handling patterns
- UI state management for async operations
- Toast notifications for user feedback
- Retry mechanisms for resilience
