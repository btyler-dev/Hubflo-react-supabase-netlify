# Agent-Specific File Management Implementation

**Created:** 2024-12-XX
**Last Updated:** 2024-12-XX

## Overview

This document captures the implementation of agent-specific file management features, including the Agent Knowledge tab, agent-specific vector stores, and the file upload workflow that allows files to be associated with specific agents rather than organization-wide.

## Key Components

### 1. Agent Knowledge Tab

#### Location and Integration

- **Component**: `src/components/agent/tabs/AgentKnowledgeTab.tsx`
- **Location**: Agent detail page between Skills and Rules tabs
- **Icon**: Files icon from lucide-react
- **Purpose**: Manage agent-specific knowledge items (files, snippets, links)

#### Features

- **Agent-Specific Context**: Automatically sets agent context for all operations
- **File Management**: Upload and manage PDF files specific to the agent
- **Snippet Management**: Create and edit text snippets for the agent
- **Link Management**: Add and manage web links for the agent
- **Visual Indicators**: Shows AI processing status for each item
- **Retry Functionality**: Allows retry of failed AI processing

#### Implementation Details

```typescript
// AgentKnowledgeTab component structure
interface AgentKnowledgeTabProps {
  agentId: string;
}

// Key features:
// - Uses agent-specific knowledge hooks
// - Filters knowledge items by agent_id
// - Provides agent-specific upload context
// - Shows agent-specific sync status
```

### 2. Agent-Specific Vector Stores

#### Vector Store Naming Convention

- **Agent Stores**: `agent-files-{agentId}`
- **Organization Stores**: `org-files-{organizationId}`
- **Purpose**: Isolate agent knowledge from organization-wide knowledge

#### Database Schema

```sql
-- knowledge_items table supports agent-specific items
CREATE TABLE knowledge_items (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  agent_id UUID NULL,  -- NULL for org-wide, agent ID for agent-specific
  title TEXT NOT NULL,
  type TEXT NOT NULL,  -- 'file', 'snippet', 'link'
  content TEXT,        -- For snippets
  file_path TEXT,      -- For files
  url TEXT,           -- For links
  ai_processed BOOLEAN DEFAULT FALSE,
  ai_file_id TEXT,    -- OpenAI file ID
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Vector Store Management

- **Creation**: Automatic creation when first agent-specific file is uploaded
- **Isolation**: Each agent has its own vector store for knowledge isolation
- **Fallback**: If agent-specific store fails, graceful degradation to organization store

### 3. File Upload Workflow

#### Agent-Specific Upload Process

1. **Context Detection**: UI detects agent context from route/props
2. **Agent Selection**: Form automatically sets agent-specific mode
3. **Database Save**: Knowledge item saved with `agent_id` field set
4. **Vector Store**: File uploaded to agent-specific vector store
5. **AI Processing**: File processed and `ai_processed` flag updated

#### Form Modifications

```typescript
// AddFileForm.tsx modifications for agent context
interface AddFileFormProps {
  onSuccess: (item?: KnowledgeItem) => void;
  agentId?: string | null; // Agent context from parent
}

// Key changes:
// - Auto-enable agent-specific mode when agentId provided
// - Remove agent selection toggle when in agent context
// - Update descriptions to reflect agent-specific upload
// - Set agent_id in database record
```

### 4. Service Layer Updates

#### FileService Enhancements

```typescript
// New agent-specific functions in fileService.ts
export async function getOrCreateAgentVectorStore(
  agentId: string,
  organizationId: string
): Promise<{ success: boolean; data?: VectorStoreResponse; error?: string }>;

export async function transferFile(
  fileId: string,
  targetAgentId: string,
  sourceAgentId: string | null,
  organizationId: string
): Promise<{ success: boolean; data?: any; error?: string }>;

export async function listAgentFiles(
  agentId: string,
  organizationId: string
): Promise<{ success: boolean; data?: any[]; error?: string }>;
```

#### Edge Function Support

- **Agent Vector Store Creation**: `createAgentVectorStore` action
- **File Transfer**: `transferFile` action for moving files between agents
- **Agent File Listing**: `listAgentFiles` action for agent-specific file queries

## UI/UX Implementation

### 1. Agent Detail Page Integration

#### Tab Structure

```typescript
// AgentDetailTabs.tsx - Updated tab structure
const tabs = [
  { key: "settings", label: "Settings", icon: Settings },
  { key: "preview", label: "Preview", icon: Eye },
  { key: "fields-pre-chat", label: "Fields", icon: FormInput },
  { key: "publish", label: "Publish", icon: Share },
  { key: "conversations", label: "Conversations", icon: MessageSquare },
  { key: "skills", label: "Skills", icon: Zap },
  { key: "knowledge", label: "Knowledge", icon: Files }, // NEW TAB
  { key: "rules", label: "Rules", icon: Book },
];
```

#### Context-Aware Forms

- **Automatic Agent Context**: Forms detect agent context and adjust behavior
- **Simplified UI**: Remove agent selection when context is clear
- **Clear Labeling**: Update form descriptions to reflect agent-specific uploads
- **Visual Feedback**: Show which agent files are being uploaded to

### 2. Knowledge Management Forms

#### AddFileForm Agent Integration

```typescript
// Agent-specific behavior in AddFileForm
const [isAgentSpecific, setIsAgentSpecific] = useState(!!initialAgentId);
const [selectedAgentId, setSelectedAgentId] = useState<string | null>(
  initialAgentId || null
);

// When agentId prop is provided:
// - isAgentSpecific defaults to true
// - selectedAgentId defaults to provided agentId
// - Agent selection toggle is hidden
// - Form descriptions updated for agent context
```

#### AddSnippetForm Agent Integration

- **Similar Pattern**: Same agent context detection as file form
- **Agent-Specific Snippets**: Snippets saved with agent_id when in agent context
- **Vector Store Routing**: Snippets uploaded to agent-specific vector store

#### AddLinkForm Agent Integration

- **Consistent Behavior**: Links also support agent-specific association
- **Metadata Tracking**: Links saved with agent_id for proper filtering

### 3. Visual Indicators and Feedback

#### Agent Context Indicators

```typescript
// Visual feedback for agent-specific uploads
{selectedAgentId && (
  <Alert className="mt-2">
    <User className="h-4 w-4" />
    <AlertTitle>Agent-Specific File</AlertTitle>
    <AlertDescription>
      This file will be uploaded for <strong>{getSelectedAgentName()}</strong>
      and will only be accessible to that agent.
    </AlertDescription>
  </Alert>
)}
```

#### Processing Status

- **AI Processing Indicators**: Show sync status for agent-specific items
- **Retry Buttons**: Allow retry of failed AI processing for agent items
- **Success Messages**: Confirm successful upload to agent-specific vector store

## Technical Implementation Details

### 1. Database Queries

#### Agent-Specific Knowledge Retrieval

```sql
-- Get all knowledge items for a specific agent
SELECT * FROM knowledge_items
WHERE agent_id = $1
ORDER BY created_at DESC;

-- Get organization-wide knowledge (accessible to all agents)
SELECT * FROM knowledge_items
WHERE organization_id = $1 AND agent_id IS NULL
ORDER BY created_at DESC;

-- Get all knowledge accessible to an agent (agent-specific + org-wide)
SELECT * FROM knowledge_items
WHERE organization_id = $1 AND (agent_id = $2 OR agent_id IS NULL)
ORDER BY created_at DESC;
```

#### AI Processing Status Tracking

```sql
-- Check AI processing status for agent items
SELECT
  type,
  ai_processed,
  COUNT(*) as count
FROM knowledge_items
WHERE agent_id = $1
GROUP BY type, ai_processed;
```

### 2. Vector Store Management

#### Agent Vector Store Creation

```typescript
// Edge function logic for agent vector stores
if (action === "createAgentVectorStore") {
  const { agentId, organizationId } = body;
  const vectorStoreName = `agent-files-${agentId}`;

  // Create or get existing vector store
  const vectorStore = await createOrGetVectorStore(vectorStoreName);

  // Save mapping in database (when constraints are fixed)
  // await saveVectorStoreMapping(organizationId, agentId, vectorStore.id);

  return vectorStore;
}
```

#### File Attachment Logic

```typescript
// Determine which vector store to use
const vectorStoreResult = finalAgentId
  ? await fileService.getOrCreateAgentVectorStore(finalAgentId, orgId)
  : await fileService.getOrCreateVectorStore("knowledge", orgId);
```

### 3. Error Handling

#### Agent-Specific Error Scenarios

1. **Agent Not Found**: Handle cases where agent ID is invalid
2. **Vector Store Creation Failure**: Fallback to organization store
3. **Permission Issues**: Ensure user has access to agent
4. **Database Constraint Violations**: Handle agent_id foreign key constraints

#### Graceful Degradation

- **Fallback to Organization Store**: If agent-specific store fails
- **Continue Without Database Tracking**: If vector store mapping fails
- **Retry Mechanisms**: Allow retry of failed agent-specific operations

## Current Status and Issues

### ✅ Implemented Features

- Agent Knowledge tab in agent detail page
- Agent-specific file upload forms
- Agent-specific vector store creation
- Database schema supports agent_id field
- UI context detection and automatic agent mode
- Visual indicators for agent-specific uploads

### ⚠️ Known Issues

1. **Database Constraints**: `vector_store_mappings` table needs constraint fixes
2. **AI Processing Status**: Need to verify `ai_processed` updates work correctly
3. **Error Recovery**: Limited automatic retry for failed operations
4. **Performance**: No caching for vector store IDs

### 🔄 In Progress

- Debugging AI processing status updates
- Fixing database constraint issues
- Improving error handling and retry mechanisms

## Future Enhancements

### 1. Advanced Agent Features

- **File Transfer Between Agents**: Move files from one agent to another
- **Bulk Operations**: Upload multiple files to agent at once
- **Agent Knowledge Analytics**: Track usage and effectiveness of agent knowledge

### 2. Permission and Security

- **Agent Access Control**: Ensure users can only access agents they own
- **Knowledge Isolation**: Verify agent knowledge is properly isolated
- **Audit Trail**: Track who uploads what to which agent

### 3. Performance Optimizations

- **Vector Store Caching**: Cache vector store IDs to reduce API calls
- **Batch Processing**: Support batch uploads for multiple files
- **Lazy Loading**: Load agent knowledge on demand

### 4. User Experience

- **Drag and Drop**: Support drag-and-drop file uploads
- **Progress Indicators**: Show upload progress for large files
- **Bulk Management**: Select and manage multiple knowledge items

## Related Components

### Database Tables

- **`knowledge_items`**: Main storage with agent_id support
- **`agents`**: Agent definitions and metadata
- **`vector_store_mappings`**: Vector store ID tracking (needs fixes)

### UI Components

- **`AgentKnowledgeTab`**: Main agent knowledge management interface
- **`AddFileForm`**: File upload with agent context
- **`AddSnippetForm`**: Snippet creation with agent context
- **`AddLinkForm`**: Link management with agent context

### Services

- **`fileService.ts`**: Client-side service for file operations
- **`file-service` Edge Function**: Server-side OpenAI integration
- **Knowledge hooks**: React hooks for knowledge management

### Integration Points

- **Agent Detail Page**: Main entry point for agent knowledge management
- **Chat Interface**: Uses agent-specific knowledge for RAG
- **Organization Knowledge**: Fallback and shared knowledge access
