# Agent-Specific File Handling Implementation

**Created:** 2025-05-23
**Last Updated:** 2025-05-23

## Overview

This document details the implementation of agent-specific file handling features in the `file-service` Edge Function. These features enable files to be uploaded, managed, and searched on a per-agent basis rather than only at the organization level.

## Implementation Details

### 1. Vector Store Management

- Added agent-specific vector store handling with naming convention `agent-files-{agent_id}`
- Maintained organization-level vector stores with naming convention `org-files-{organization_id}`
- Created helper function `getAppropriateVectorStore` to determine which vector store to use based on context

```typescript
export async function getAppropriateVectorStore(
  organizationId: string,
  agentId: string | null,
  apiKey: string
): Promise<VectorStoreResponse> {
  // Use agent-specific or organization-level vector store as appropriate
}
```

### 2. File Operations Extensions

- Extended file upload to support agent_id parameter
- Added agent context to file responses
- Implemented agent-specific file listing
- Added file transfer between agents

```typescript
export async function uploadFile(
  file: File,
  purpose: string = "assistants",
  sourceType: string | null = null,
  apiKey: string,
  agentId?: string,
  organizationId?: string
): Promise<FileUploadResponse> {
  // Implementation with agent-specific handling
}
```

### 3. New API Endpoints

Added the following new API endpoints:

- **List Agent Files**

  ```
  POST /file-service
  Body: { action: "listAgentFiles", agent_id, organization_id }
  ```

- **Transfer File**

  ```
  POST /file-service
  Body: { action: "transferFile", file_id, target_agent_id, source_agent_id, organization_id }
  ```

- **Create Agent Vector Store**
  ```
  POST /file-service
  Body: { action: "createAgentVectorStore", agentId, organizationId }
  ```

### 4. Automatic Vector Store Creation

- Implemented automatic vector store creation for agents
- When uploading a file with agent_id, automatically:
  1. Gets or creates the agent's vector store
  2. Attaches the file to that vector store
  3. Returns the file with agent_id in the response

## Technical Design

### Type System Updates

- Added agent_id and organization_id fields to request and response types
- Created new specific request types for agent operations:
  - `AgentFilesListRequest`
  - `TransferFileRequest`

### Vector Store Management

1. Organization-level vector stores (historical approach)

   - Shared store for all files in the organization
   - Used for backward compatibility

2. Agent-specific vector stores (new approach)
   - Each agent has its own vector store
   - Naming convention: `agent-files-{agent_id}`
   - Created on-demand when needed

### File Management Flow

1. **File Upload**

   - Accepts optional agent_id parameter
   - If agent_id provided, associates file with that agent
   - Automatically attaches to the appropriate vector store

2. **File Transfer**

   - Changes file association from one agent to another
   - Updates vector store attachments accordingly

3. **File Listing**
   - Can filter files by agent_id
   - Supports both organization-wide and agent-specific views

## Implementation Notes

- OpenAI's API doesn't natively support agent-level file organization
- Agent association is maintained in our application and database
- File transfers involve updating database records, not re-uploading files

## Future Considerations

1. **Performance Optimization**

   - Consider caching for frequently accessed vector stores
   - Implement batch operations for file transfers

2. **Security Enhancements**

   - Add more granular permissions for agent file management
   - Implement validation to ensure users can only access appropriate agents' files

3. **User Experience**
   - Develop UI components for moving files between agents
   - Add file usage analytics per agent

## Testing Approach

Agent-specific file handling should be tested with the following scenarios:

1. Uploading files with and without agent_id
2. Transferring files between agents
3. Listing files for a specific agent
4. Creating vector stores for new agents
5. Backward compatibility with existing organization-level files
