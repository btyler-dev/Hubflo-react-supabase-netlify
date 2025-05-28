# Edge Function: chat-with-agent Maintenance

**Created:** 2024-12-19
**Last Updated:** 2024-12-19

## Overview

Updated the chat-with-agent Edge Function to support agent-specific file search capabilities. This allows agents to access both their own dedicated file collections and organization-level files for RAG (Retrieval Augmented Generation) functionality.

## Critical Fix (2024-12-19)

### First User Message Not Included in OpenAI Request

**Problem:** The first user message in a conversation was not being sent to OpenAI, causing the AI to respond based only on system context without seeing the user's actual input.

**Root Cause:** In `lib/openai-service.ts`, the user message was only added to the OpenAI request when `previousResponseId` existed (subsequent messages), but not for the first message where `previousResponseId` is null.

**Fix Applied:**
- Modified the logic to always include the user message if it exists
- Separated the handling of `previousResponseId` for conversation continuity
- This ensures both first and subsequent messages include the user's actual input

**Code Changes:**
```typescript
// Before (problematic):
if (previousResponseId && previousResponseId.startsWith("resp_") && lastUserMessage) {
  openAIRequestBody.previous_response_id = previousResponseId;
  input.push({ type: "message", role: "user", content: lastUserMessage.content });
}

// After (fixed):
// Always add the user message if it exists
if (lastUserMessage) {
  input.push({ type: "message", role: "user", content: lastUserMessage.content });
}

// Handle previous response ID separately for conversation continuity
if (previousResponseId && previousResponseId.startsWith("resp_")) {
  openAIRequestBody.previous_response_id = previousResponseId;
}
```

**Impact:** This fix ensures that users' first messages are properly processed by the AI, eliminating the issue where the AI would respond generically without acknowledging the user's specific input.

## Recent Changes (2024-12-19)

### 1. Vector Store Service Updates

**File:** `supabase/functions/chat-with-agent/lib/vector-service.ts`

- **Added Functions:**

  - `fetchOrganizationVectorStore()` - Gets organization-level vector store
  - `fetchAgentVectorStore()` - Gets agent-specific vector store
  - `getAvailableVectorStores()` - Gets all available vector stores for an agent

- **Updated Logic:**
  - `fetchVectorStoreId()` now acts as legacy wrapper for backward compatibility
  - Vector store queries now filter by `agent_id` field in `vector_store_mappings` table
  - Organization stores have `agent_id = null`, agent stores have specific `agent_id`

### 2. OpenAI Service Updates

**File:** `supabase/functions/chat-with-agent/lib/openai-service.ts`

- **Updated `buildTools()` Function:**
  - Added check for `agent.allow_file_search` settings
  - Supports both legacy vector store ID and new agent-specific file search
  - Only adds `file_search` tool when explicitly enabled or legacy vector store exists
  - Enhanced logging to show which vector stores are being used

### 3. Main Function Updates

**File:** `supabase/functions/chat-with-agent/index.ts`

- **Vector Store Resolution:**
  - Replaced `fetchVectorStoreId()` with `getAvailableVectorStores()`
  - Now gets both agent-specific and organization-level vector stores
  - Uses first available vector store for backward compatibility
  - Maintains existing API contract while adding new functionality

## File Search Skill Integration

### Agent Settings Structure

```typescript
// Agent.allow_file_search expected structure
{
  "enabled": boolean,
  "file_count"?: number,
  "total_size"?: number,
  "last_updated"?: string
}
```

### Vector Store Priority

1. **Agent-Specific Vector Store** (if exists): `agent-files-{agentId}`
2. **Organization Vector Store** (fallback): `org-files-{organizationId}`

### Database Schema Requirements

- `vector_store_mappings` table must have `agent_id` column
- Organization mappings: `agent_id = null`
- Agent mappings: `agent_id = specific agent UUID`

## Function Dependencies

### Internal Dependencies

- `lib/vector-service.ts` - Vector store management
- `lib/openai-service.ts` - OpenAI API integration
- `lib/logger.ts` - Logging utilities
- `lib/utils.ts` - Common utilities
- `lib/types.ts` - Type definitions

### External Dependencies

- OpenAI API (file_search tool)
- Supabase database (`vector_store_mappings` table)
- Environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`

## Environment Variables

```bash
OPENAI_API_KEY=sk-...           # OpenAI API key for file search
SUPABASE_URL=https://...        # Supabase project URL
SUPABASE_SERVICE_ROLE_KEY=...   # Service role key for database access
```

## Error Handling

### Vector Store Errors

- Graceful fallback when agent vector store not found
- Continues with organization vector store if available
- Logs appropriate warnings for debugging

### File Search Errors

- Function continues without file search if vector stores unavailable
- Maintains chat functionality even when RAG fails
- Comprehensive error logging for troubleshooting

## Performance Considerations

### Vector Store Queries

- Single query per agent to get available vector stores
- Caches vector store IDs within request scope
- Minimal database overhead

### OpenAI Integration

- Only adds file_search tool when explicitly needed
- Reduces token usage when file search not enabled
- Maintains existing response time characteristics

## Testing Scenarios

### 1. Agent with File Search Enabled

- Agent has `allow_file_search.enabled = true`
- Agent has dedicated vector store
- Should include file_search tool in OpenAI request

### 2. Agent without File Search

- Agent has `allow_file_search.enabled = false` or undefined
- Should not include file_search tool
- Should maintain normal chat functionality

### 3. Legacy Organization Files

- Agent without dedicated vector store
- Organization has vector store
- Should fall back to organization vector store

### 4. No Vector Stores Available

- Neither agent nor organization has vector stores
- Should continue without file_search tool
- Should not cause function failure

## Monitoring and Debugging

### Key Log Messages

- `Found agent vector store ID: {id} for agent {agentId}` - Agent store found
- `Found organization vector store ID: {id}` - Org store found
- `Found {count} vector stores for agent {agentId}` - Summary of available stores
- `Added file_search capability for agent {agentId}` - Tool successfully added

### Common Issues

1. **Missing vector_store_mappings**: Check database schema
2. **Incorrect agent_id filtering**: Verify query parameters
3. **OpenAI API errors**: Check API key and vector store IDs
4. **File search not working**: Verify agent settings and vector store content

## Future Enhancements

### 1. Multiple Vector Store Support

- Currently uses first available vector store
- Could be enhanced to use multiple vector stores simultaneously
- OpenAI supports multiple vector_store_ids in file_search tool

### 2. Dynamic Vector Store Selection

- Could implement logic to choose best vector store based on query
- Agent-specific for personal queries, organization for general queries

### 3. File Search Analytics

- Track usage of agent vs organization vector stores
- Monitor file search effectiveness per agent
- Optimize vector store content based on usage patterns

## Related Components

### Frontend Components

- `src/components/agent/tabs/AgentSkillsTab.tsx` - File search skill toggle
- `src/components/knowledge/KnowledgeFilesTab.tsx` - File management UI

### Backend Services

- `supabase/functions/file-service/` - File upload and management
- `src/services/fileService.ts` - Client-side file operations

### Database Tables

- `vector_store_mappings` - Vector store to agent/org mapping
- `knowledge_items` - File metadata with agent_id
- `agents` - Agent settings including allow_file_search

This implementation provides a solid foundation for agent-specific file search while maintaining backward compatibility with existing organization-level file functionality.
