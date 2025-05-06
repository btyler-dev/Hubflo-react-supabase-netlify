# RAG Integration with OpenAI File Search

**Created:** 2024-06-14
**Last Updated:** 2024-06-18

## Overview

This document records the agreed-upon steps for introducing Retrieval-Augmented Generation (RAG) into the FirmAgent codebase. Based on new information, we're simplifying our approach by leveraging OpenAI's managed File Search + Vector Store workflow instead of implementing our own pgvector-based solution.

## Key Goals

1. Reduce hallucinations and improve answer quality by grounding the LLM with project-specific knowledge.
2. Keep infrastructure simple and leverage OpenAI's managed services.
3. Respect existing Cursor rules: ReusableServices, etc.
4. Minimize the amount of custom code by using the built-in OpenAI tooling.

---

## Step-by-Step Implementation Plan

### 1. Create `fileService.ts` for OpenAI Files API

Create a service to handle file operations with OpenAI Files API:

```typescript
// src/services/fileService.ts
import { getSupabaseUrls } from "@/utils/supabase";

// Get Supabase URLs for functions
const { functionsUrl, anonKey } = getSupabaseUrls();

/**
 * Interface for file upload response
 */
export interface FileUploadResponse {
  file_id: string;
  filename: string;
  purpose: string;
  status: string;
}

/**
 * Interface for vector store response
 */
export interface VectorStoreResponse {
  id: string;
  name: string;
  file_counts: {
    total: number;
    completed: number;
    in_progress: number;
    failed: number;
  };
}

/**
 * Uploads a file to OpenAI and gets a file_id
 */
export async function uploadFile(
  file: File,
  metadata?: Record<string, string>
) {
  try {
    // Use the Edge Function to upload to avoid exposing API keys
    const formData = new FormData();
    formData.append("file", file);
    formData.append("purpose", "assistants");

    if (metadata) {
      formData.append("metadata", JSON.stringify(metadata));
    }

    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${anonKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to upload file");
    }

    return {
      success: true,
      data: (await response.json()) as FileUploadResponse,
    };
  } catch (error) {
    console.error("Error uploading file:", error);
    return { success: false, error };
  }
}

/**
 * Creates a vector store or gets an existing one
 */
export async function getOrCreateVectorStore(
  name: string,
  organizationId: string
) {
  try {
    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "createVectorStore",
        name: `${name}-${organizationId}`,
        organizationId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to create vector store");
    }

    return {
      success: true,
      data: (await response.json()) as VectorStoreResponse,
    };
  } catch (error) {
    console.error("Error creating vector store:", error);
    return { success: false, error };
  }
}

/**
 * Attaches a file to a vector store
 */
export async function attachFileToVectorStore(
  vectorStoreId: string,
  fileId: string
) {
  try {
    const response = await fetch(`${functionsUrl}/file-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        action: "attachFile",
        vectorStoreId,
        fileId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.error || "Failed to attach file to vector store"
      );
    }

    return { success: true, data: await response.json() };
  } catch (error) {
    console.error("Error attaching file to vector store:", error);
    return { success: false, error };
  }
}

export default {
  uploadFile,
  getOrCreateVectorStore,
  attachFileToVectorStore,
};
```

### 2. Create `file-service` Edge Function

Create a new Edge Function to handle file uploads and vector store operations:

```typescript
// supabase/functions/file-service/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get OpenAI API key
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openAIApiKey) {
      throw new Error("Missing OpenAI API key");
    }

    // Handle file upload
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      const purpose = (formData.get("purpose") as string) || "assistants";
      const metadata = (formData.get("metadata") as string) || "{}";

      if (!file) {
        return new Response(JSON.stringify({ error: "No file provided" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Prepare form data for OpenAI
      const openAIFormData = new FormData();
      openAIFormData.append("file", file);
      openAIFormData.append("purpose", purpose);

      if (metadata && metadata !== "{}") {
        openAIFormData.append("metadata", metadata);
      }

      // Upload to OpenAI
      const uploadResponse = await fetch("https://api.openai.com/v1/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
        },
        body: openAIFormData,
      });

      if (!uploadResponse.ok) {
        const error = await uploadResponse.json();
        throw new Error(
          `OpenAI API error: ${uploadResponse.status} - ${
            error.error?.message || "Unknown error"
          }`
        );
      }

      const data = await uploadResponse.json();

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Handle JSON requests for vector store operations
    const body = await req.json();
    const { action } = body;

    if (action === "createVectorStore") {
      const { name } = body;

      if (!name) {
        return new Response(
          JSON.stringify({ error: "Vector store name is required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Try to get existing vector store first
      const listResponse = await fetch(
        "https://api.openai.com/v1/vector_stores",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
            "OpenAI-Beta": "assistants=v2",
            "Content-Type": "application/json",
          },
        }
      );

      if (listResponse.ok) {
        const vectorStores = await listResponse.json();
        const existingStore = vectorStores.data?.find(
          (store) => store.name === name
        );

        if (existingStore) {
          return new Response(JSON.stringify(existingStore), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      // Create new vector store
      const createResponse = await fetch(
        "https://api.openai.com/v1/vector_stores",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
            "OpenAI-Beta": "assistants=v2",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name }),
        }
      );

      if (!createResponse.ok) {
        const error = await createResponse.json();
        throw new Error(
          `OpenAI API error: ${createResponse.status} - ${
            error.error?.message || "Unknown error"
          }`
        );
      }

      const data = await createResponse.json();

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "attachFile") {
      const { vectorStoreId, fileId } = body;

      if (!vectorStoreId || !fileId) {
        return new Response(
          JSON.stringify({ error: "Vector store ID and file ID are required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Attach file to vector store
      const attachResponse = await fetch(
        `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
            "OpenAI-Beta": "assistants=v2",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ file_id: fileId }),
        }
      );

      if (!attachResponse.ok) {
        const error = await attachResponse.json();
        throw new Error(
          `OpenAI API error: ${attachResponse.status} - ${
            error.error?.message || "Unknown error"
          }`
        );
      }

      const data = await attachResponse.json();

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in file-service:", error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
```

### 3. Modify `chat-with-agent` Edge Function to Use File Search

Update the existing `chat-with-agent` Edge Function to use the File Search tool:

```typescript
// In supabase/functions/chat-with-agent/index.ts
// (partial code - add to the existing file)

// Before calling OpenAI API, we need to get the vector store ID for this agent/organization
const getVectorStoreId = async (agent, supabaseUrl, supabaseKey) => {
  try {
    if (!agent.organization_id) return null;

    // Query vector_store_mappings table
    const response = await fetch(
      `${supabaseUrl}/rest/v1/vector_store_mappings?organization_id=eq.${agent.organization_id}&select=vector_store_id`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    return data[0]?.vector_store_id || null;
  } catch (error) {
    console.error("Error getting vector store ID:", error);
    return null;
  }
};

// In the main handler, add the file_search tool if a vector store ID was found

const vectorStoreId = await getVectorStoreId(agent, supabaseUrl, supabaseKey);

if (vectorStoreId) {
  console.log(`[DEBUG-RAG] Found vector store ID: ${vectorStoreId}`);

  // Add the file_search tool to tools array
  tools.push({
    type: "function",
    function: {
      name: "file_search",
      description: "Search for information in uploaded files",
      parameters: {
        type: "object",
        properties: {
          vector_store_id: {
            type: "string",
            description: "The ID of the vector store to search",
          },
          query: {
            type: "string",
            description: "The search query",
          },
          max_results: {
            type: "integer",
            description: "Maximum number of results to return",
          },
        },
        required: ["vector_store_id", "query"],
      },
    },
  });

  // Add instructions about available files/knowledge to the system message
  systemMessage += "\n\n--- DOCUMENT SEARCH CAPABILITY ---\n";
  systemMessage +=
    "You have the ability to search through uploaded documents for this organization. ";
  systemMessage +=
    "When you need specific information about policies, procedures, or other details, ";
  systemMessage +=
    "use the file_search function with a clear, specific query. ";
  systemMessage +=
    "The search will return the most relevant passages from the documents.";
  systemMessage +=
    "\nWhen citing information from documents, include the source file name in your response.";

  // Pass the vector store ID as a parameter to the OpenAI API
  openAIRequestBody.tool_choice = {
    type: "auto",
  };

  // Elsewhere, in the response handling code, look for file_search tool calls
  // and include the results in your response
}
```

### 4. Create Database Table for Vector Store Mappings

Create a database table to store the mapping between organizations and their vector store IDs:

```sql
-- SQL migration
CREATE TABLE vector_store_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vector_store_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE UNIQUE INDEX idx_vector_store_mappings_org_id ON vector_store_mappings (organization_id);
```

### 5. Create Knowledge Management UI

Implement a UI for managing knowledge items:

```tsx
// src/components/KnowledgeManager.tsx (simplified)
import React, { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { useToast } from "./ui/use-toast";
import {
  uploadFile,
  getOrCreateVectorStore,
  attachFileToVectorStore,
} from "@/services/fileService";

export function KnowledgeManager({
  organizationId,
}: {
  organizationId: string;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const { toast } = useToast();

  // Fetch existing files
  useEffect(() => {
    // ... fetch existing files logic
  }, [organizationId]);

  const handleFileUpload = async () => {
    if (files.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select files to upload",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      // 1. Get or create vector store for this organization
      const vectorStoreResult = await getOrCreateVectorStore(
        "knowledge",
        organizationId
      );

      if (!vectorStoreResult.success) {
        throw new Error("Failed to get or create vector store");
      }

      const vectorStoreId = vectorStoreResult.data.id;

      // 2. Upload each file and attach to vector store
      for (const file of files) {
        // Upload file
        const uploadResult = await uploadFile(file, { organizationId });

        if (!uploadResult.success) {
          toast({
            title: `Failed to upload ${file.name}`,
            description: "Please try again later",
            variant: "destructive",
          });
          continue;
        }

        const fileId = uploadResult.data.file_id;

        // Attach to vector store
        const attachResult = await attachFileToVectorStore(
          vectorStoreId,
          fileId
        );

        if (!attachResult.success) {
          toast({
            title: `Failed to process ${file.name}`,
            description: "The file was uploaded but could not be processed",
            variant: "destructive",
          });
          continue;
        }

        // Add to list of uploaded files
        setUploadedFiles((prev) => [...prev, { id: fileId, name: file.name }]);

        toast({
          title: `File uploaded successfully`,
          description: `${file.name} has been uploaded and is being processed`,
        });
      }

      // Clear selection
      setFiles([]);
    } catch (error) {
      console.error("Error uploading files:", error);
      toast({
        title: "Error uploading files",
        description:
          error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Knowledge Management</h2>
      <p className="text-gray-500">
        Upload documents to enhance your AI's knowledge base
      </p>

      <Tabs defaultValue="upload">
        <TabsList>
          <TabsTrigger value="upload">Upload Files</TabsTrigger>
          <TabsTrigger value="manage">Manage Files</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="p-4">
          <Card>
            <CardHeader>
              <CardTitle>Upload Knowledge Files</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                type="file"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              <div className="mt-4">
                <Button
                  onClick={handleFileUpload}
                  disabled={uploading || files.length === 0}
                >
                  {uploading ? "Uploading..." : "Upload Files"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage" className="p-4">
          {/* File management UI */}
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

### 6. Auto-Process Existing Knowledge Items

Create a script to process existing knowledge items from your database and upload them to OpenAI:

```typescript
// scripts/migrate-knowledge-to-openai.ts
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
import path from "path";
import { OpenAI } from "openai";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const openaiApiKey = process.env.VITE_OPENAI_API_KEY!;

const openai = new OpenAI({ apiKey: openaiApiKey });
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
  try {
    // Get all organizations
    const { data: orgs, error: orgsError } = await supabase
      .from("organizations")
      .select("id, name");

    if (orgsError) throw orgsError;

    console.log(`Found ${orgs.length} organizations`);

    for (const org of orgs) {
      // Get knowledge items for this organization
      const { data: items, error: itemsError } = await supabase
        .from("knowledge_items")
        .select("*")
        .eq("organization_id", org.id);

      if (itemsError) {
        console.error(
          `Error fetching knowledge items for org ${org.id}:`,
          itemsError
        );
        continue;
      }

      if (!items || items.length === 0) {
        console.log(`No knowledge items found for org ${org.id}`);
        continue;
      }

      console.log(
        `Processing ${items.length} knowledge items for organization ${org.name} (${org.id})`
      );

      // Create vector store for this organization if it doesn't exist
      const vectorStoreName = `knowledge-${org.id}`;
      let vectorStoreId;

      try {
        const vectorStores = await openai.vectorStores.list();
        const existingStore = vectorStores.data.find(
          (store) => store.name === vectorStoreName
        );

        if (existingStore) {
          vectorStoreId = existingStore.id;
          console.log(`Using existing vector store: ${vectorStoreId}`);
        } else {
          const newStore = await openai.vectorStores.create({
            name: vectorStoreName,
          });
          vectorStoreId = newStore.id;
          console.log(`Created new vector store: ${vectorStoreId}`);
        }

        // Save mapping in the database
        await supabase.from("vector_store_mappings").upsert(
          {
            organization_id: org.id,
            vector_store_id: vectorStoreId,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "organization_id",
          }
        );
      } catch (error) {
        console.error(`Error creating vector store for org ${org.id}:`, error);
        continue;
      }

      // Process each knowledge item
      for (const item of items) {
        try {
          // Create temp file
          const tempFilePath = path.join(__dirname, `temp-${uuidv4()}.txt`);
          const content = `${item.title}\n\n${item.content || ""}`;

          fs.writeFileSync(tempFilePath, content);

          // Upload to OpenAI
          const fileUpload = await openai.files.create({
            file: fs.createReadStream(tempFilePath),
            purpose: "assistants",
          });

          console.log(`Uploaded file: ${fileUpload.id} (${item.title})`);

          // Attach to vector store
          await openai.vectorStores.files.create(vectorStoreId, {
            fileId: fileUpload.id,
          });

          console.log(
            `Attached file ${fileUpload.id} to vector store ${vectorStoreId}`
          );

          // Clean up temp file
          fs.unlinkSync(tempFilePath);
        } catch (error) {
          console.error(`Error processing knowledge item ${item.id}:`, error);
        }
      }
    }

    console.log("Migration completed");
  } catch (error) {
    console.error("Migration error:", error);
  }
}

run();
```

## Key Decision Points

- **Managed vs Custom Vector DB** – Using OpenAI's managed vector store instead of pgvector simplifies the implementation.
- **Document Processing** – Leveraging OpenAI's built-in chunking and embedding instead of building custom pipeline.
- **Search Approach** – Using the file_search tool that combines keyword and semantic search.

## Benefits

- **Simplified Architecture** – No need to maintain pgvector or implement custom embedding logic.
- **Reduced API Costs** – No separate embedding API calls required when using OpenAI's File Search.
- **Better Performance** – OpenAI's vector search is optimized for their models.
- **Future Proofing** – The File Search API will likely evolve with OpenAI's capabilities.

## Considerations for Future Development

- **API Dependency** – We're now more dependent on OpenAI's specific APIs.
- **Cost Monitoring** – Monitor file storage and API usage costs.
- **Migration Strategy** – If needed, we could export vector data and move to a self-hosted solution.
