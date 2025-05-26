# Agent-Specific File Handling Implementation Plan

## Overview

This document outlines the plan to implement agent-specific file handling in the application, building on the database changes already made (agent_id column in knowledge_items) and the refactored file-service Edge Function.

## Implementation Steps

### 1. Backend Updates

1. **Update File-Service Edge Function**

   - Add support for agent_id parameter in file upload requests
   - Implement agent-specific vector store naming and management
   - Create function to get files for a specific agent

2. **Update Database Queries**

   - Modify queries in the application to filter knowledge_items by agent_id
   - Update insertions to include agent_id from the frontend

3. **Implement Migration for Existing Data**
   - Create a migration script to handle existing files (set default agent or leave organization-wide)

### 2. Frontend Updates

1. **Update File Upload UI**

   - Add agent selection dropdown when uploading files
   - Send agent_id with file upload requests

2. **Update Knowledge Management UI**

   - Filter file listings by the selected agent
   - Implement UI to move files between agents

3. **Update Agent Configuration UI**
   - Add toggles for enabling/disabling file search per agent (uses allow_file_search column)

### 3. Testing Plan

1. **Unit Tests**

   - Test vector store creation with agent_id
   - Test file upload with agent_id
   - Test database queries with agent_id filtering

2. **Integration Tests**

   - End-to-end file upload and retrieval by agent
   - Test file search in agent conversations

3. **Migration Testing**
   - Verify existing files are handled correctly
   - Test backward compatibility

## Technical Design Details

### API Endpoints

1. **File Upload**

   ```
   POST /file-service
   Body: { file, agentId (optional) }
   ```

2. **List Files for Agent**

   ```
   POST /file-service
   Body: { action: "listFilesForAgent", agentId }
   ```

3. **Transfer File to Agent**
   ```
   POST /file-service
   Body: { action: "transferFile", fileId, targetAgentId }
   ```

### Database Changes (Already Implemented)

1. **knowledge_items table**

   - New column: agent_id (UUID, nullable, references agents.id)
   - Index on (organization_id, agent_id)

2. **agents table**

   - New column: allow_file_search (JSONB)
   - Default: `{ "enabled": true }`

3. **vector_store_mappings**
   - New column: agent_id (UUID, nullable, references agents.id)
   - Index on agent_id

## UI Mockups

1. **File Upload Dialog**

   - Add dropdown "Assign to Agent" (optional)
   - Default to "Organization-wide" or "None"

2. **Knowledge Base View**
   - Add filter dropdown for agents
   - Show agent name next to each file
   - Add action to transfer file to another agent

## Timeline

1. **Phase 1: Backend Implementation** (1-2 days)

   - Update file-service Edge Function
   - Modify database queries

2. **Phase 2: Frontend Updates** (2-3 days)

   - Update UI components
   - Implement new workflows

3. **Phase 3: Testing and Deployment** (1-2 days)
   - Comprehensive testing
   - Deploy to staging
   - Production rollout

## Future Considerations

1. **Permissions System**

   - Implement role-based access to agent-specific files
   - Control which team members can manage files for which agents

2. **Shared Files Library**

   - Implement a way to share files between specific agents
   - Create a common knowledge base with selective agent access

3. **Usage Analytics**
   - Track which agents are using which files
   - Provide insights on file usage patterns
