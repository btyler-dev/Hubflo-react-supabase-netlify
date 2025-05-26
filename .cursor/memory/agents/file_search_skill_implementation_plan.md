# File Search Skill Implementation Plan

**Created:** 2024-12-19
**Last Updated:** 2024-12-19

## Overview

Implement file search as an agent "skill" similar to web search, but with files scoped to individual agents rather than organizations. This allows users to upload specific files for each agent and gives agents the ability to search through their dedicated file collections.

## Current State Analysis

### Current File Storage (Organization-Level)

- Files are stored in `knowledge_items` table with `organization_id`
- Files are organization-wide, not agent-specific
- Vector embeddings are stored in OpenAI vector stores
- File search uses OpenAI's built-in `file_search` tool

### Web Search Pattern (Reference Implementation)

- Stored as `allow_web_search` column in `agents` table
- UI in `AgentSkillsTab.tsx` with toggle and configuration modal
- Edge function conditionally adds `web_search_preview` tool
- Settings stored as JSON object with multiple options

## Implementation Plan

### Phase 1: Database Schema Changes

#### 1.1 Add Agent-Specific File Storage

```sql
-- Migration: add_agent_file_search_skill.sql

-- Add file search skill configuration to agents table
ALTER TABLE agents
ADD COLUMN IF NOT EXISTS allow_file_search JSONB DEFAULT '{"enabled": false}'::jsonb;

-- Add comment
COMMENT ON COLUMN agents.allow_file_search IS 'File search skill configuration. JSON object with enabled boolean and other settings';

-- Add agent_id to knowledge_items for agent-specific files
ALTER TABLE knowledge_items
ADD COLUMN IF NOT EXISTS agent_id UUID REFERENCES agents(id) ON DELETE CASCADE;

-- Create index for agent-specific file queries
CREATE INDEX IF NOT EXISTS idx_knowledge_items_agent_id ON knowledge_items(agent_id);

-- Create index for combined agent + organization queries
CREATE INDEX IF NOT EXISTS idx_knowledge_items_agent_org ON knowledge_items(agent_id, organization_id);

-- Extend vector_store_mappings to support agent-specific vector stores
ALTER TABLE vector_store_mappings
ADD COLUMN IF NOT EXISTS agent_id UUID REFERENCES agents(id) ON DELETE CASCADE;

-- Update unique constraint for vector_store_mappings
DROP INDEX IF EXISTS vector_store_mappings_organization_id_key;
CREATE UNIQUE INDEX idx_vector_store_mappings_org_agent
ON vector_store_mappings (organization_id, agent_id)
WHERE agent_id IS NOT NULL;

-- Maintain unique constraint for org-level mappings (where agent_id is NULL)
CREATE UNIQUE INDEX idx_vector_store_mappings_org
ON vector_store_mappings (organization_id)
WHERE agent_id IS NULL;
```

#### 1.2 Data Migration Strategy

```sql
-- Optional: Migrate existing organization files to specific agents
-- This would be a manual process or UI-driven migration
-- For now, keep existing files as organization-level (agent_id = NULL)
```

### Phase 2: TypeScript Types

#### 2.1 File Search Settings Interface

```typescript
// src/types/fileSearchSettings.ts

export interface FileSearchSettings {
  /**
   * Whether file search is enabled for this agent
   */
  enabled: boolean;

  /**
   * Number of files uploaded for this agent
   */
  file_count?: number;

  /**
   * Total size of files in bytes
   */
  total_size?: number;

  /**
   * Last updated timestamp
   */
  last_updated?: string;
}

export interface AgentFile {
  id: string;
  title: string;
  file_name: string;
  file_type: string;
  file_size: number;
  upload_date: string;
  ai_processed: boolean;
  processing_status: "pending" | "processing" | "completed" | "failed";
}

export interface VectorStoreMapping {
  id: string;
  organization_id: string;
  agent_id: string | null;
  vector_store_id: string;
  created_at?: string;
  updated_at?: string;
}
```

#### 2.2 Update Database Types

```typescript
// Update src/types/database.types.ts
// Add allow_file_search to agents table type
// Add agent_id to knowledge_items table type
// Add agent_id to vector_store_mappings table type
```

### Phase 3: Backend Services

#### 3.1 Agent File Management Service

```typescript
// src/services/agentFileService.ts

export const agentFileService = {
  // Get files for a specific agent
  async getAgentFiles(agentId: string, organizationId: string): Promise<{
    data: AgentFile[] | null;
    error: Error | null;
  }>,

  // Upload file for specific agent
  async uploadFileForAgent(
    agentId: string,
    organizationId: string,
    file: File,
    title?: string
  ): Promise<{
    data: AgentFile | null;
    error: Error | null;
  }>,

  // Delete agent file
  async deleteAgentFile(
    agentId: string,
    fileId: string
  ): Promise<{
    success: boolean;
    error: Error | null;
  }>,

  // Get agent file search settings
  async getFileSearchSettings(agentId: string): Promise<{
    data: FileSearchSettings | null;
    error: Error | null;
  }>,

  // Update file search settings
  async updateFileSearchSettings(
    agentId: string,
    settings: FileSearchSettings
  ): Promise<{
    success: boolean;
    error: Error | null;
  }>
};
```

#### 3.2 Vector Store Management

```typescript
// src/services/vectorStoreService.ts

export const vectorStoreService = {
  // Get vector store for organization
  async getOrganizationVectorStore(organizationId: string): Promise<{
    vectorStoreId: string | null;
    error: Error | null;
  }>,

  // Get vector store for agent
  async getAgentVectorStore(agentId: string, organizationId: string): Promise<{
    vectorStoreId: string | null;
    error: Error | null;
  }>,

  // Create vector store for agent
  async createAgentVectorStore(agentId: string, organizationId: string): Promise<{
    vectorStoreId: string | null;
    error: Error | null;
  }>,

  // Add file to vector store
  async addFileToVectorStore(
    vectorStoreId: string,
    fileId: string
  ): Promise<{
    success: boolean;
    error: Error | null;
  }>,

  // Remove file from vector store
  async removeFileFromVectorStore(
    vectorStoreId: string,
    fileId: string
  ): Promise<{
    success: boolean;
    error: Error | null;
  }>,

  // Delete agent's vector store
  async deleteAgentVectorStore(agentId: string, organizationId: string): Promise<{
    success: boolean;
    error: Error | null;
  }>

  // Implement vector store mapping operations
  async getVectorStoreMapping(
    organizationId: string,
    agentId?: string | null
  ): Promise<{
    mapping: VectorStoreMapping | null;
    error: Error | null;
  }>,

  async createVectorStoreMapping(
    organizationId: string,
    vectorStoreId: string,
    agentId?: string | null
  ): Promise<{
    mapping: VectorStoreMapping | null;
    error: Error | null;
  }>,
};
```

### Phase 4: UI Components

#### 4.1 File Search Skill Card (in AgentSkillsTab)

```tsx
// Add to src/components/agent/tabs/AgentSkillsTab.tsx

// File Search Skill
<div className={isFileSearchActive ? "relative" : ""}>
  {isFileSearchActive && (
    <Badge
      className="absolute -top-2 right-6 z-10 bg-green-500 text-white font-semibold"
      variant="secondary"
    >
      Active
    </Badge>
  )}
  <div
    className={
      isFileSearchActive ? "ring-1 ring-green-300 rounded-lg h-full" : "h-full"
    }
  >
    <SkillCard
      icon={<FileText className="h-5 w-5" />}
      title="File Search"
      subtitle="Allow your agent to search through uploaded files and documents"
      enabled={isFileSearchActive}
      onToggle={handleFileSearchToggle}
      vertical={true}
      configSection={
        isFileSearchActive ? renderFileSearchConfigSection() : undefined
      }
    />
  </div>
</div>
```

#### 4.2 File Search Configuration Modal

```tsx
// src/components/agent/skills/FileSearchModal.tsx

interface FileSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  agentId: string;
  organizationId: string;
  initialSettings: FileSearchSettings;
  onSave: (settings: FileSearchSettings) => Promise<boolean>;
}

const FileSearchModal: React.FC<FileSearchModalProps> = ({
  isOpen,
  onClose,
  agentId,
  organizationId,
  initialSettings,
  onSave,
}) => {
  // State for file management
  const [files, setFiles] = useState<AgentFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // File upload handler
  const handleFileUpload = async (selectedFiles: FileList) => {
    // Implementation for uploading files to agent
  };

  // File deletion handler
  const handleFileDelete = async (fileId: string) => {
    // Implementation for deleting agent files
  };

  // Render file list with upload/delete capabilities
  // Similar to WebSearchModal but for file management
};
```

#### 4.3 File Upload Component

```tsx
// src/components/agent/skills/AgentFileUpload.tsx

interface AgentFileUploadProps {
  agentId: string;
  organizationId: string;
  onFileUploaded: (file: AgentFile) => void;
  onUploadProgress: (progress: number) => void;
}

const AgentFileUpload: React.FC<AgentFileUploadProps> = ({
  agentId,
  organizationId,
  onFileUploaded,
  onUploadProgress,
}) => {
  // Drag & drop file upload
  // Progress tracking
  // File type validation
  // Size limits
};
```

### Phase 5: Edge Function Updates

#### 5.1 Update OpenAI Service

```typescript
// supabase/functions/chat-with-agent/lib/openai-service.ts

export async function buildTools(agent: Agent): Promise<any[]> {
  const tools: any[] = [];

  // ... existing tools (scheduling, web search)

  // Add file search tool if enabled for this agent
  const fileSearchSettings = agent.allow_file_search as FileSearchSettings;
  if (fileSearchSettings?.enabled) {
    // Get vector store mapping for this agent
    const { mapping } = await vectorStoreService.getVectorStoreMapping(
      agent.organization_id,
      agent.id
    );

    if (mapping?.vector_store_id) {
      tools.push({
        type: "file_search",
        vector_store_ids: [mapping.vector_store_id],
      });

      logger.info(
        `Added file search capability for agent ${agent.id} using vector store ${mapping.vector_store_id}`,
        "FILE_SEARCH"
      );
    } else {
      // Fallback to organization vector store if agent doesn't have one
      const { mapping: orgMapping } =
        await vectorStoreService.getVectorStoreMapping(agent.organization_id);

      if (orgMapping?.vector_store_id) {
        tools.push({
          type: "file_search",
          vector_store_ids: [orgMapping.vector_store_id],
        });

        logger.info(
          `Added organization file search capability for agent ${agent.id} using vector store ${orgMapping.vector_store_id}`,
          "FILE_SEARCH"
        );
      }
    }
  }

  return tools;
}
```

#### 5.2 Update Message Builder

```typescript
// supabase/functions/chat-with-agent/lib/message-builder.ts

export function generateFileSearchInstructions(agent: Agent): string {
  const fileSearchSettings = agent.allow_file_search as FileSearchSettings;

  if (!fileSearchSettings?.enabled) {
    return "";
  }

  return `
File Search Instructions:
- You have access to uploaded files and documents specific to this agent
- Use file search when users ask about content that might be in uploaded documents
- Always cite the specific file name when referencing information from files
- If information isn't found in files, clearly state that and use your general knowledge
  `;
}
```

### Phase 6: Migration Strategy

#### 6.1 Gradual Migration Approach

1. **Phase 6.1**: Add new columns and UI without breaking existing functionality
2. **Phase 6.2**: Allow users to migrate organization files to specific agents
3. **Phase 6.3**: New file uploads go to agent-specific storage by default
4. **Phase 6.4**: Eventually deprecate organization-level file storage

#### 6.2 Backward Compatibility

- Keep existing organization-level files working
- Add UI to "assign" organization files to specific agents
- Maintain existing vector stores until migration is complete

### Phase 7: Vector Store Management Logic

#### 7.1 How Vector Stores are Created and Managed

```typescript
// Managing vector stores

// When enabling file search for an agent:
async function enableFileSearchForAgent(
  agentId: string,
  organizationId: string
) {
  // 1. Check if agent already has a vector store
  const { mapping } = await vectorStoreService.getVectorStoreMapping(
    organizationId,
    agentId
  );

  if (mapping) {
    return mapping.vector_store_id;
  }

  // 2. Create a new vector store for this agent
  const vectorStoreName = `agent-files-${agentId}`;
  const { id: vectorStoreId } = await openai.vectorStores.create({
    name: vectorStoreName,
  });

  // 3. Store mapping in database
  const { mapping: newMapping } =
    await vectorStoreService.createVectorStoreMapping(
      organizationId,
      vectorStoreId,
      agentId
    );

  return newMapping?.vector_store_id;
}

// When uploading a file for an agent:
async function processAgentFile(
  file: File,
  agentId: string,
  organizationId: string
) {
  // 1. Get agent's vector store
  const { mapping } = await vectorStoreService.getVectorStoreMapping(
    organizationId,
    agentId
  );

  if (!mapping?.vector_store_id) {
    throw new Error("Agent does not have a vector store configured");
  }

  // 2. Upload file to storage
  const filePath = await uploadFileToStorage(file);

  // 3. Create knowledge item with agent_id
  const { data: knowledgeItem } = await supabase
    .from("knowledge_items")
    .insert({
      title: file.name,
      type: "file",
      file_path: filePath,
      agent_id: agentId,
      organization_id: organizationId,
      // other fields...
    })
    .select()
    .single();

  // 4. Upload to OpenAI
  const openaiFile = await uploadFileToOpenAI(file);

  // 5. Add to agent's vector store
  await openai.vectorStores.files.create(mapping.vector_store_id, {
    file_id: openaiFile.id,
  });

  // 6. Update knowledge item with AI file ID
  await supabase
    .from("knowledge_items")
    .update({
      ai_file_id: openaiFile.id,
      ai_processed: true,
    })
    .eq("id", knowledgeItem.id);

  return knowledgeItem;
}
```

### Phase 8: User Experience Flow

#### 8.1 Enabling File Search Skill

1. User goes to Agent Settings → Skills tab
2. Clicks toggle on "File Search" skill card
3. Backend creates agent-specific vector store & mapping in `vector_store_mappings`
4. Modal opens showing:
   - Enable/disable toggle
   - File upload area
   - List of uploaded files
   - Storage usage information

#### 8.2 File Management

1. Drag & drop files into upload area
2. Files are processed and added to agent's vector store
3. Each file is stored with `agent_id` in `knowledge_items`
4. Real-time progress tracking
5. File list with delete options
6. Storage usage tracking

#### 8.3 Agent Conversation

1. Agent automatically has access to file search when skill is enabled
2. Agent can search through files when relevant to user queries
3. Agent cites specific files when using information from them

## Benefits of This Approach

### 1. Agent Specialization

- Each agent can have its own specialized knowledge base
- Users can upload relevant files per agent use case
- Better organization and relevance

### 2. User Control

- Fine-grained control over which files each agent can access
- Easy to manage and organize files per agent
- Clear separation of concerns

### 3. Scalability

- Agent-specific vector stores are more efficient
- Easier to manage storage and costs per agent
- Better performance with smaller, focused knowledge bases

### 4. Consistency with Web Search Pattern

- Follows established UI/UX patterns
- Consistent skill management approach
- Familiar user experience

### 5. Centralized Management

- All vector store mappings in one table
- Consistent query patterns for fetching vector stores
- Support for both org-level and agent-level mappings

## Implementation Priority

### High Priority (MVP)

1. Database schema changes (including vector_store_mappings updates)
2. Basic file upload for agents
3. File search skill toggle in UI
4. Edge function integration

### Medium Priority

1. File management UI (delete, organize)
2. Storage usage tracking
3. File processing status indicators

### Low Priority (Future)

1. File sharing between agents
2. Bulk file operations
3. Advanced file search filters
4. File versioning

## Technical Considerations

### Storage Costs

- Each agent will have its own vector store
- Monitor and track storage usage per agent
- Consider storage limits per plan

### Performance

- Smaller, focused vector stores should perform better
- Agent-specific searches are more relevant
- Consider caching strategies

### Security

- Ensure files are properly scoped to agents
- Implement proper access controls
- Audit file access and usage

## Success Metrics

1. **Adoption Rate**: Percentage of agents with file search enabled
2. **File Upload Volume**: Number of files uploaded per agent
3. **Search Usage**: Frequency of file search in conversations
4. **User Satisfaction**: Feedback on file search relevance and accuracy
5. **Performance**: Response times for file search queries

## Next Steps

1. Create database migration for agent file search and vector store mappings
2. Implement basic file upload service with agent-specific vector stores
3. Add file search skill to AgentSkillsTab
4. Update edge function to support agent file search
5. Test with sample files and agents
6. Gather user feedback and iterate
