# Agent-Specific File Management Implementation

**Created:** 2024-12-19
**Last Updated:** 2024-12-19

## Overview

Implemented a comprehensive agent-specific file management system that allows files to be uploaded and organized either at the organization level (accessible to all agents) or for specific agents (accessible only to that agent). The system includes a Finder/Explorer-style interface with context menus and file operations.

## Key Features Implemented

### 1. Agent-Specific File Upload

- **Toggle Switch**: Users can choose between organization-level or agent-specific uploads
- **Agent Selector**: Dropdown to select which agent should have access to the file
- **Visual Feedback**: Clear alerts showing upload destination
- **Smart Defaults**: Inherits context from the current folder selection

### 2. Finder/Explorer-Style Interface

- **Left Sidebar**: Folder structure with organization files and agent folders
- **File Count Badges**: Shows number of files in each folder
- **Main Content Area**: File list with metadata (name, size, date)
- **Visual Icons**: Building icon for organization, folder icons for agents
- **Hover Effects**: Smooth transitions and interactive states

### 3. File Operations

- **Download**: Direct download from Supabase storage
- **Transfer**: Move files between agents or to organization level
- **Delete**: Remove files with confirmation dialog
- **Context Menu**: Right-click access to all file operations

### 4. Vector Store Management

- **Organization Vector Store**: Named "org-files-{organizationId}"
- **Agent Vector Stores**: Named "agent-files-{agentId}"
- **Automatic Creation**: Vector stores created on-demand when files are uploaded
- **OpenAI Integration**: Files automatically processed for AI search

## Technical Implementation

### File Service Updates

```typescript
// New functions added to fileService.ts
-getOrCreateAgentVectorStore(agentId, organizationId) -
  getVectorStoreIdForAgent(agentId) -
  transferFile(fileId, targetAgentId, sourceAgentId, organizationId) -
  listAgentFiles(agentId, organizationId);
```

### Database Schema

- Added `agent_id` field to `knowledge_items` table
- Files with `agent_id = null` are organization-level
- Files with `agent_id` set are agent-specific

### Component Structure

```
KnowledgeFilesTab.tsx (Main interface)
├── AddKnowledgeItemDialog.tsx (Modal wrapper)
├── AddFileForm.tsx (Upload form with agent selection)
├── useAgentList.ts (Hook for fetching agents)
└── fileService.ts (Backend operations)
```

## UI Components and Patterns

### Agent Selection Interface

- **Switch Component**: Toggle between organization/agent-specific
- **Select Component**: Agent dropdown with user icons
- **Alert Components**: Visual feedback for upload destination
- **Validation**: Prevents submission without agent selection when required

### File Browser Interface

- **Sidebar Navigation**: Folder tree with file counts
- **File List View**: Cards with file metadata and actions
- **Context Menu**: Right-click operations (download, move, delete)
- **Hover Actions**: Quick access buttons on file hover
- **Empty States**: Helpful messaging when folders are empty

### File Operations

- **Transfer Dialog**: Visual agent selection instead of dropdown
- **Delete Confirmation**: Standard alert dialog with file name
- **Download Progress**: Toast notifications and loading states
- **Error Handling**: Comprehensive error messages and retry options

## Vector Store Architecture

### Organization Files

- **Vector Store Name**: `org-files-{organizationId}`
- **Access**: Available to all agents in the organization
- **Use Case**: Shared documents, company policies, general knowledge

### Agent Files

- **Vector Store Name**: `agent-files-{agentId}`
- **Access**: Only available to the specific agent
- **Use Case**: Agent-specific training data, specialized knowledge

### File Processing Flow

1. File uploaded to Supabase Storage
2. Record created in `knowledge_items` table with `agent_id`
3. File uploaded to OpenAI for processing
4. Appropriate vector store retrieved/created
5. File attached to vector store
6. Database updated with `ai_processed` status

## Key Design Decisions

### 1. Backward Compatibility

- Existing organization-level files remain accessible
- No migration required for existing data
- Gradual adoption of agent-specific features

### 2. Vector Store Naming Convention

- Clear, predictable naming pattern
- Easy to identify organization vs agent stores
- Supports multiple organizations and agents

### 3. UI/UX Approach

- Familiar desktop file manager experience
- Context menus for power users
- Visual folder metaphor for organization
- Clear visual indicators for file ownership

### 4. File Transfer Logic

- Files can be moved between agents
- Organization files can be moved to agents
- Agent files can be moved to organization or other agents
- Vector store associations updated automatically

## Performance Considerations

### 1. Lazy Loading

- Agent list loaded once and cached
- File lists filtered client-side for responsiveness
- Vector stores created only when needed

### 2. Error Recovery

- Retry mechanisms for failed AI processing
- Graceful degradation when vector stores unavailable
- Clear error messages with actionable steps

### 3. Memory Management

- Efficient file filtering and sorting
- Minimal re-renders with proper React patterns
- Cleanup of event listeners and subscriptions

## Future Enhancement Opportunities

### 1. Bulk Operations

- Multi-select files for batch operations
- Bulk transfer between agents
- Batch delete with confirmation

### 2. File Sharing

- Share agent files with other agents temporarily
- Permission-based access control
- File sharing history and audit logs

### 3. Advanced Search

- Search across agent files
- Filter by file type, date, processing status
- Full-text search within file contents

### 4. File Versioning

- Track file updates and changes
- Version history for important documents
- Rollback capabilities

## Testing Considerations

### 1. File Upload Testing

- Test organization vs agent-specific uploads
- Verify vector store creation and association
- Test file processing and AI integration

### 2. File Operations Testing

- Download functionality across different file types
- Transfer operations between agents
- Delete operations with proper cleanup

### 3. UI/UX Testing

- Context menu functionality
- Responsive design across devices
- Accessibility compliance

### 4. Error Scenario Testing

- Network failures during upload
- Vector store creation failures
- File corruption or invalid formats

## Maintenance Notes

### 1. Vector Store Cleanup

- Monitor for orphaned vector stores
- Implement cleanup for deleted agents
- Regular maintenance of file associations

### 2. Storage Management

- Monitor Supabase storage usage
- Implement file size limits and quotas
- Archive or compress old files

### 3. Performance Monitoring

- Track file upload success rates
- Monitor vector store performance
- Watch for memory leaks in file operations

## Related Components and Files

### Core Files

- `src/components/knowledge/KnowledgeFilesTab.tsx`
- `src/components/knowledge/forms/AddFileForm.tsx`
- `src/services/fileService.ts`
- `src/hooks/agent/useAgentList.ts`

### Supporting Files

- `src/hooks/knowledge/useKnowledgeItems.ts`
- `src/types/knowledge.ts`
- `supabase/functions/file-service/index.ts`

### Database Tables

- `knowledge_items` (with agent_id field)
- `agents` (for agent selection)
- `organizations` (for organization context)

This implementation provides a solid foundation for agent-specific file management while maintaining the flexibility to expand with additional features as needed.
