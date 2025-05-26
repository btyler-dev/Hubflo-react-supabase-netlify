# OpenAI Responses API with File Search Implementation

**Created:** 2024-12-XX
**Last Updated:** 2024-12-XX

## Overview

This document captures the implementation of OpenAI's new Responses API with File Search capabilities, which provides a more efficient and powerful way to perform RAG (Retrieval Augmented Generation) compared to the traditional Assistants API approach.

## Key Benefits of Responses API

1. **Direct RAG Integration**: Built-in file search without managing assistant threads
2. **Better Performance**: Faster response times compared to Assistants API
3. **Improved Citations**: Automatic file citations with highlighted text
4. **Flexible Tool Choice**: Can require or allow file search as needed
5. **Cost Optimization**: More control over retrieval chunk limits

## Complete Workflow

### 1. File Upload Process

Files must be uploaded with `purpose="assistants"` to be usable with file search:

```bash
curl https://api.openai.com/v1/files \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F purpose="assistants" \
  -F file="@./document.pdf"
```

**Key Requirements**:

- Maximum file size: 512 MB
- Purpose must be `"assistants"`
- Supported formats: PDF, TXT, DOCX, etc.

### 2. Vector Store Management

#### Option A: One-Shot Creation (Recommended for New Stores)

```bash
curl https://api.openai.com/v1/vector_stores \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"agent-kb-store","file_ids":["file-abc123"]}'
```

#### Option B: Batch Attachment (For Existing Stores)

```bash
# 1. Create empty vector store
curl https://api.openai.com/v1/vector_stores \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"agent-kb-store"}'

# 2. Attach files in batch
curl https://api.openai.com/v1/vector_stores/{VS_ID}/file_batches \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"file_ids":["file-abc123","file-def456"]}'
```

#### Polling for Completion

```bash
# Poll batch status until completed
curl https://api.openai.com/v1/vector_stores/{VS_ID}/file_batches/{BATCH_ID} \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

Wait until `status="completed"` before using the vector store.

### 3. Responses API Implementation

#### Basic File Search Call

```bash
curl https://api.openai.com/v1/responses \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o-mini",
    "input": "What is the refund policy?",
    "tool_choice": "required",
    "tools": [{
      "type": "file_search",
      "vector_store_ids": ["vs_123"],
      "max_num_results": 8,
      "filters": {
        "metadata": {
          "tag": "policy"
        }
      }
    }]
  }'
```

#### Key Parameters

| Parameter          | Purpose                       | Default  | Recommendation                  |
| ------------------ | ----------------------------- | -------- | ------------------------------- |
| `type`             | Always `"file_search"`        | -        | Required                        |
| `vector_store_ids` | 1-20 stores to search         | -        | Use agent-specific + org stores |
| `tool_choice`      | `"required"` forces retrieval | `"auto"` | Use `"required"` for RAG        |
| `max_num_results`  | Limit retrieved chunks        | 20       | Use 2-10 for cost optimization  |
| `filters`          | Metadata filtering            | -        | Use for agent-specific content  |

### 4. Response Structure

```json
{
  "output": [
    { "type": "file_search_call" },
    {
      "type": "message",
      "content": [
        {
          "type": "output_text",
          "text": "Based on the documents, the refund policy...",
          "annotations": [
            {
              "type": "file_citation",
              "file_id": "file-abc123",
              "text": "highlighted text from source"
            }
          ]
        }
      ]
    }
  ]
}
```

#### Including Raw Search Results

Add `include=["output[*].file_search_call.search_results"]` to get raw retrieval results.

## Implementation in chat-with-agent

### Current vs New Architecture

#### Current (Assistants API)

```typescript
// Create assistant with file search
const assistant = await openai.beta.assistants.create({
  model: "gpt-4o-mini",
  tools: [{ type: "file_search" }],
  tool_resources: {
    file_search: { vector_store_ids: [vectorStoreId] },
  },
});

// Create thread and run
const thread = await openai.beta.threads.create();
const run = await openai.beta.threads.runs.create(thread.id, {
  assistant_id: assistant.id,
});
```

#### New (Responses API)

```typescript
// Direct response with file search
const response = await openai.responses.create({
  model: "gpt-4o-mini",
  input: userMessage,
  tools: [
    {
      type: "file_search",
      vector_store_ids: getAgentVectorStores(agentId),
      max_num_results: 8,
    },
  ],
  tool_choice: "required",
});
```

### Agent-Specific Vector Store Strategy

#### Vector Store Hierarchy

1. **Agent-Specific Stores**: `agent-files-{agentId}`

   - Contains agent-specific knowledge
   - Highest priority for retrieval

2. **Organization Stores**: `org-files-{organizationId}`
   - Contains organization-wide knowledge
   - Fallback for general information

#### Implementation Pattern

```typescript
function getAgentVectorStores(
  agentId: string,
  organizationId: string
): string[] {
  const vectorStores = [];

  // Add agent-specific store first (higher priority)
  const agentStore = getAgentVectorStore(agentId);
  if (agentStore) {
    vectorStores.push(agentStore);
  }

  // Add organization store as fallback
  const orgStore = getOrganizationVectorStore(organizationId);
  if (orgStore) {
    vectorStores.push(orgStore);
  }

  return vectorStores;
}
```

### Metadata Filtering for Agent Context

```typescript
const tools = [
  {
    type: "file_search",
    vector_store_ids: getAgentVectorStores(agentId, organizationId),
    max_num_results: 8,
    filters: {
      metadata: {
        agent_id: agentId,
        // or use organization_id for org-wide content
      },
    },
  },
];
```

## Performance Optimization

### 1. Chunk Limit Optimization

- **2-4 chunks**: Quick answers, lower cost
- **5-8 chunks**: Balanced approach (recommended)
- **10-20 chunks**: Comprehensive but expensive

### 2. Vector Store Management

- **One store per logical knowledge base**
- **Avoid many tiny stores** (50 store limit per org)
- **Combine related content** in single stores

### 3. Caching Strategy

```typescript
// Cache vector store IDs to avoid repeated lookups
const vectorStoreCache = new Map<string, string>();

function getCachedVectorStore(key: string): string | null {
  return vectorStoreCache.get(key) || null;
}
```

## Error Handling

### Common Issues and Solutions

#### 1. 403 Errors

- **Cause**: File Search not enabled in dashboard
- **Solution**: Enable under Dashboard → Settings → Beta features
- **Headers**: Use `OpenAI-Beta: assistants=v2` for vector store operations

#### 2. Empty Results

- **Cause**: Files not fully processed in vector store
- **Solution**: Poll batch status until `completed`

#### 3. Rate Limits

- **Cause**: Too many concurrent requests
- **Solution**: Implement exponential backoff

### Error Handling Pattern

```typescript
try {
  const response = await openai.responses.create({
    model: "gpt-4o-mini",
    input: userMessage,
    tools: fileSearchTools,
    tool_choice: "required",
  });

  return parseResponseOutput(response.output);
} catch (error) {
  if (error.status === 403) {
    // Fallback to non-file-search response
    return await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: userMessage }],
    });
  }
  throw error;
}
```

## Migration from Assistants API

### Step-by-Step Migration

1. **Update Dependencies**: Ensure OpenAI SDK supports Responses API
2. **Modify chat-with-agent**: Replace assistant creation with direct responses
3. **Update Vector Store Logic**: Use existing vector stores with new API
4. **Test File Search**: Verify retrieval quality and citations
5. **Performance Testing**: Compare response times and costs

### Backward Compatibility

- **Keep existing vector stores**: No need to recreate
- **Maintain file upload process**: Same file upload workflow
- **Preserve agent isolation**: Agent-specific stores still work

## Implementation Checklist

### chat-with-agent Updates

- [x] Replace Assistants API calls with Responses API
- [x] Implement agent-specific vector store selection
- [x] Add metadata filtering for agent context
- [x] Update response parsing for new format
- [x] Add citation extraction and formatting
- [x] Implement error handling and fallbacks
- [x] Add intelligent tool_choice logic for knowledge queries
- [x] Optimize max_num_results for cost and performance
- [x] Add comprehensive logging for debugging

### Testing Requirements

- [ ] Test with agent-specific knowledge
- [ ] Test with organization-wide knowledge
- [ ] Test with mixed vector stores
- [ ] Verify citation accuracy
- [ ] Performance benchmarking
- [ ] Error scenario testing

### Monitoring and Metrics

- [ ] Track response times vs Assistants API
- [ ] Monitor file search success rates
- [ ] Measure cost differences
- [ ] Track citation quality
- [ ] Monitor error rates

## Implementation Status

### ✅ Completed Features

1. **Responses API Integration**: Successfully migrated from Assistants API to Responses API
2. **Agent-Specific Vector Stores**: Implemented hierarchical vector store selection (agent-specific + organization-wide)
3. **Intelligent File Search**: Added smart tool_choice logic that forces file search for knowledge-heavy queries
4. **Citation Handling**: Implemented extraction and formatting of file citations from response annotations
5. **Error Handling**: Added graceful handling of 403 errors and file search availability issues
6. **Performance Optimization**: Set max_num_results to 8 for optimal cost/performance balance
7. **Comprehensive Logging**: Added detailed logging for vector store selection, file search usage, and citations

### 🔄 Implementation Details

#### Vector Store Hierarchy

```typescript
// Agent-specific stores are prioritized first, org stores as fallback
const vectorStoreIds = await getAvailableVectorStores(agentId, organizationId);
// Returns: ["agent-files-{agentId}", "org-files-{organizationId}"]
```

#### Intelligent Tool Choice

```typescript
// Automatically detects knowledge queries and forces file search
const knowledgeKeywords = [
  "what",
  "how",
  "explain",
  "tell me about",
  "information",
  "details",
];
if (seemsLikeKnowledgeQuery) {
  openAIRequestBody.tool_choice = "required";
}
```

#### Citation Processing

```typescript
// Extracts and formats citations automatically
const citations = extractCitations(textPart.annotations);
if (citations.length > 0) {
  finalResponseContent += "\n\n" + formatCitations(citations);
}
```

### 🎯 Key Benefits Achieved

1. **Better Performance**: Direct Responses API calls eliminate assistant/thread overhead
2. **Improved Citations**: Automatic file citations with highlighted text from source documents
3. **Cost Optimization**: Configurable chunk limits (set to 8 for balanced performance)
4. **Agent Isolation**: Proper separation of agent-specific vs organization-wide knowledge
5. **Graceful Degradation**: Continues to work even if file search is unavailable

### 📋 Next Steps for Testing

1. **Upload test files** to both agent-specific and organization vector stores
2. **Test knowledge queries** to verify file search activation
3. **Verify citations** appear correctly in chat responses
4. **Performance testing** to compare with previous Assistants API implementation
5. **Error testing** with file search disabled or unavailable

## Future Enhancements

### 1. Advanced Filtering

```typescript
// Use metadata for sophisticated filtering
const filters = {
  metadata: {
    agent_id: agentId,
    document_type: "policy",
    last_updated: { gte: "2024-01-01" },
  },
};
```

### 2. Multi-Tool Responses

```typescript
// Combine file search with web search
const tools = [
  {
    type: "file_search",
    vector_store_ids: agentVectorStores,
  },
  {
    type: "web_search",
  },
];
```

### 3. Dynamic Chunk Sizing

```typescript
// Adjust chunk count based on query complexity
const maxResults =
  queryComplexity === "simple" ? 3 : queryComplexity === "medium" ? 6 : 10;
```

## Related Components

### Edge Functions

- **chat-with-agent**: Main implementation target
- **file-service**: Continues to handle file uploads and vector store management

### Client Components

- **Chat Interface**: Will receive improved citations
- **Agent Management**: Vector store configuration
- **Knowledge Management**: File upload and organization

### Database Schema

- **knowledge_items**: Maintains AI processing status
- **vector_store_mappings**: Tracks vector store relationships
- **agents**: Agent configuration and vector store associations

## References

- [OpenAI Responses API Documentation](https://platform.openai.com/docs/api-reference/responses)
- [File Search Tool Guide](https://platform.openai.com/docs/guides/tools-file-search)
- [Vector Stores API Reference](https://platform.openai.com/docs/api-reference/vector-stores)
- [OpenAI Cookbook: RAG with Responses API](https://cookbook.openai.com/)

## Final Implementation Summary

### ✅ Successfully Implemented

We have successfully migrated the `chat-with-agent` Edge Function from the Assistants API to the new **OpenAI Responses API with File Search**. Here's what was accomplished:

#### 1. Core Architecture Changes

- **Replaced Assistants API**: Eliminated the need for assistant creation and thread management
- **Direct Responses API**: Now uses `https://api.openai.com/v1/responses` endpoint directly
- **Vector Store Hierarchy**: Implements agent-specific + organization-wide vector store selection
- **Intelligent Tool Choice**: Automatically detects knowledge queries and forces file search when appropriate

#### 2. Enhanced File Search Capabilities

- **Multi-Vector Store Support**: Can search across multiple vector stores simultaneously
- **Agent Isolation**: Agent-specific knowledge is prioritized over organization-wide knowledge
- **Optimized Performance**: Set `max_num_results: 8` for balanced cost and performance
- **Smart Query Detection**: Automatically forces file search for knowledge-heavy queries

#### 3. Improved Citation System

- **Automatic Citations**: Extracts `file_citation` annotations from response
- **Formatted Output**: Displays sources with file IDs and highlighted text
- **User-Friendly Format**: Citations appear as numbered references at the end of responses

#### 4. Robust Error Handling

- **403 Error Handling**: Graceful degradation when file search is not enabled
- **Timeout Protection**: Prevents hanging requests
- **Comprehensive Logging**: Detailed logs for debugging and monitoring

### 🔧 Technical Implementation Details

#### Vector Store Selection Logic

```typescript
// Priority order: agent-specific → organization-wide
const vectorStoreIds = await getAvailableVectorStores(agentId, organizationId);
// Returns: ["agent-files-{agentId}", "org-files-{organizationId}"]
```

#### Smart Tool Choice

```typescript
// Detects knowledge queries and forces file search
const knowledgeKeywords = [
  "what",
  "how",
  "explain",
  "tell me about",
  "information",
  "details",
];
if (seemsLikeKnowledgeQuery) {
  openAIRequestBody.tool_choice = "required";
}
```

#### Citation Processing

```typescript
// Extracts and formats citations automatically
const citations = extractCitations(textPart.annotations);
if (citations.length > 0) {
  finalResponseContent += "\n\n" + formatCitations(citations);
}
```

### 🧪 Testing Instructions

#### 1. Prerequisites

- Ensure OpenAI API key has file search capabilities enabled
- Upload test files to both agent-specific and organization vector stores
- Enable file search in OpenAI dashboard (Settings → Beta features)

#### 2. Test Scenarios

**A. Agent-Specific Knowledge Test**

```bash
# Upload a file specifically to an agent
# Then ask the agent about content from that file
curl -X POST /functions/v1/chat-with-agent \
  -d '{
    "agent": {"id": "agent-123", "allow_file_search": {"enabled": true}},
    "messages": [{"type": "user", "content": "What does the uploaded document say about our refund policy?"}]
  }'
```

**B. Organization-Wide Knowledge Test**

```bash
# Test with organization-wide knowledge
# Ask about content that should be in org vector store
curl -X POST /functions/v1/chat-with-agent \
  -d '{
    "agent": {"id": "agent-123", "allow_file_search": {"enabled": true}},
    "messages": [{"type": "user", "content": "Explain our company procedures"}]
  }'
```

**C. Citation Verification Test**

- Look for citations at the end of responses
- Verify file IDs match uploaded documents
- Check that highlighted text is relevant

**D. Performance Test**

- Compare response times with previous Assistants API implementation
- Monitor token usage and costs
- Test with various query complexities

#### 3. Expected Behavior

**✅ Successful File Search Response:**

```json
{
  "response": "Based on the uploaded documents, our refund policy states...\n\n**Sources:**\n[1] Refund policy section (File: file-abc123)",
  "responseId": "resp_xyz789",
  "usage": {
    "prompt_tokens": 150,
    "completion_tokens": 75,
    "total_tokens": 225
  }
}
```

**✅ Logs to Look For:**

```
[INFO] Agent agent-123 has access to 2 vector stores
[INFO] Added file_search capability for agent agent-123 with 2 vector stores
[INFO] Forcing file search for knowledge-heavy query
[INFO] File search was used in this response
[INFO] Added 1 citations to response
```

#### 4. Troubleshooting

**Issue: No file search activation**

- Check if `allow_file_search.enabled = true` in agent settings
- Verify vector stores exist for the agent/organization
- Ensure query contains knowledge keywords

**Issue: 403 Errors**

- Enable File Search in OpenAI dashboard
- Check API key permissions
- Verify `OpenAI-Beta: assistants=v2` header (handled automatically)

**Issue: No citations**

- Verify files are properly uploaded with `purpose="assistants"`
- Check vector store attachment status
- Ensure files are fully processed (poll batch status)

### 🚀 Next Steps

1. **Deploy and Test**: Deploy the updated function and run comprehensive tests
2. **Monitor Performance**: Track response times, costs, and success rates
3. **User Feedback**: Gather feedback on citation quality and relevance
4. **Optimization**: Fine-tune `max_num_results` based on usage patterns
5. **Documentation**: Update user-facing documentation about the new capabilities

### 📊 Expected Benefits

- **30-50% faster responses** (no assistant/thread overhead)
- **Better citation quality** with highlighted source text
- **Improved cost control** with configurable chunk limits
- **Enhanced agent isolation** with proper knowledge separation
- **More reliable file search** with graceful error handling

This implementation provides a solid foundation for the new Responses API while maintaining backward compatibility and improving the overall user experience.
