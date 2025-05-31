import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { processLinkContent } from "./lib/linkProcessor.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

    // Log the request information
    console.log(`[DEBUG] Processing ${req.method} request to ${req.url}`);
    console.log(`[DEBUG] Content-Type: ${req.headers.get("content-type")}`);

    // Handle file upload
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      const purpose = (formData.get("purpose") as string) || "assistants";
      const sourceType = (formData.get("source_type") as string) || null;
      const agentId = (formData.get("agent_id") as string) || null;
      const organizationId =
        (formData.get("organization_id") as string) || null;

      if (!file) {
        return new Response(JSON.stringify({ error: "No file provided" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Log information about the upload
      console.log(
        `Uploading file: ${file.name}, size: ${file.size} bytes, type: ${
          file.type
        }, source: ${sourceType || "unknown"}, agent: ${agentId || "none"}, org: ${organizationId || "none"}`
      );

      // Prepare form data for OpenAI
      const openAIFormData = new FormData();
      openAIFormData.append("file", file);
      openAIFormData.append("purpose", purpose);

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

      // Add source_type to response if it was provided
      if (sourceType) {
        data.source_type = sourceType;
      }

      // If agent_id and organization_id are provided, try to attach to agent vector store
      if (agentId && organizationId) {
        try {
          console.log(
            `[DEBUG] Processing agent-specific vector store for agent ${agentId}`
          );

          // Create agent-specific vector store name
          const vectorStoreName = `agent-files-${agentId}`;

          // Try to get or create the vector store
          let vectorStoreId = null;

          // First try to list existing vector stores to find the agent's store
          try {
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
                (store: any) => store.name === vectorStoreName
              );

              if (existingStore) {
                vectorStoreId = existingStore.id;
                console.log(
                  `[DEBUG] Found existing agent vector store: ${vectorStoreId}`
                );
              }
            }
          } catch (listError: unknown) {
            const errorMessage =
              listError instanceof Error
                ? listError.message
                : String(listError);
            console.log(
              `[DEBUG] Could not list vector stores: ${errorMessage}`
            );
          }

          // If no existing store found, create a new one
          if (!vectorStoreId) {
            try {
              const createResponse = await fetch(
                "https://api.openai.com/v1/vector_stores",
                {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${openAIApiKey}`,
                    "OpenAI-Beta": "assistants=v2",
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({ name: vectorStoreName }),
                }
              );

              if (createResponse.ok) {
                const newStore = await createResponse.json();
                vectorStoreId = newStore.id;
                console.log(
                  `[DEBUG] Created new agent vector store: ${vectorStoreId}`
                );
              } else {
                console.log(
                  `[DEBUG] Could not create vector store: ${createResponse.status}`
                );
              }
            } catch (createError: unknown) {
              const errorMessage =
                createError instanceof Error
                  ? createError.message
                  : String(createError);
              console.log(
                `[DEBUG] Error creating vector store: ${errorMessage}`
              );
            }
          }

          // If we have a vector store, attach the file
          if (vectorStoreId) {
            try {
              const attachResponse = await fetch(
                `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
                {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${openAIApiKey}`,
                    "OpenAI-Beta": "assistants=v2",
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({ file_id: data.id }),
                }
              );

              if (attachResponse.ok) {
                console.log(
                  `[DEBUG] File attached to agent vector store successfully`
                );
              } else {
                console.log(
                  `[DEBUG] Could not attach file to vector store: ${attachResponse.status}`
                );
              }
            } catch (attachError: unknown) {
              const errorMessage =
                attachError instanceof Error
                  ? attachError.message
                  : String(attachError);
              console.log(
                `[DEBUG] Error attaching file to vector store: ${errorMessage}`
              );
            }
          }
        } catch (vectorError: unknown) {
          const errorMessage =
            vectorError instanceof Error
              ? vectorError.message
              : String(vectorError);
          console.log(
            `[DEBUG] Vector store processing failed, but file upload succeeded: ${errorMessage}`
          );
        }
      }

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Handle JSON requests for vector store operations
    let body;
    try {
      body = await req.json();
      console.log(`[DEBUG] Request body action: ${body.action}`);
    } catch (parseError: unknown) {
      console.error("[ERROR] Failed to parse request JSON:", parseError);
      const errorMessage =
        parseError instanceof Error ? parseError.message : String(parseError);
      return new Response(
        JSON.stringify({
          error: "Invalid JSON in request body",
          details: errorMessage,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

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
      try {
        console.log(
          `[DEBUG] Listing vector stores to check for existing store named: ${name}`
        );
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
            (store: any) => store.name === name
          );

          if (existingStore) {
            console.log(
              `[DEBUG] Found existing vector store: ${existingStore.id}`
            );
            return new Response(JSON.stringify(existingStore), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
      } catch (fetchError) {
        console.error("[ERROR] Error fetching vector stores:", fetchError);
      }

      // Create new vector store
      try {
        console.log(`[DEBUG] Creating new vector store: ${name}`);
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
        console.log(`[DEBUG] Vector store created: ${data.id}`);

        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (createError) {
        console.error("[ERROR] Error creating vector store:", createError);
        throw createError;
      }
    }

    if (action === "createAgentVectorStore") {
      const { agentId, organizationId } = body;

      if (!agentId || !organizationId) {
        return new Response(
          JSON.stringify({
            error: "Agent ID and Organization ID are required",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const vectorStoreName = `agent-files-${agentId}`;

      // Try to get existing vector store first
      try {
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
            (store: any) => store.name === vectorStoreName
          );

          if (existingStore) {
            console.log(
              `[DEBUG] Found existing agent vector store: ${existingStore.id}`
            );
            return new Response(JSON.stringify(existingStore), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
      } catch (fetchError) {
        console.error("[ERROR] Error fetching vector stores:", fetchError);
      }

      // Create new agent vector store
      try {
        console.log(
          `[DEBUG] Creating new agent vector store: ${vectorStoreName}`
        );
        const createResponse = await fetch(
          "https://api.openai.com/v1/vector_stores",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openAIApiKey}`,
              "OpenAI-Beta": "assistants=v2",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ name: vectorStoreName }),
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
        console.log(`[DEBUG] Agent vector store created: ${data.id}`);

        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (createError) {
        console.error(
          "[ERROR] Error creating agent vector store:",
          createError
        );
        throw createError;
      }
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

      try {
        console.log(
          `[DEBUG] Attaching file ${fileId} to vector store ${vectorStoreId}`
        );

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
        console.log(`[DEBUG] File attached successfully: ${fileId}`);

        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (attachError) {
        console.error(
          "[ERROR] Error attaching file to vector store:",
          attachError
        );
        throw attachError;
      }
    }

    if (action === "uploadTextAsFile") {
      const { content, filename, agent_id, organization_id } = body;

      if (!content || !filename) {
        return new Response(
          JSON.stringify({ error: "Content and filename are required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Convert text to a file
      const textBlob = new Blob([content], { type: "text/plain" });
      const formData = new FormData();
      formData.append(
        "file",
        new File([textBlob], filename, { type: "text/plain" })
      );
      formData.append("purpose", "assistants");

      // Upload to OpenAI
      const uploadResponse = await fetch("https://api.openai.com/v1/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
        },
        body: formData,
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

      // If agent_id and organization_id are provided, try to attach to agent vector store
      if (agent_id && organization_id) {
        try {
          const vectorStoreName = `agent-files-${agent_id}`;

          // Try to get or create the vector store (simplified version)
          let vectorStoreId = null;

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
              (store: any) => store.name === vectorStoreName
            );

            if (existingStore) {
              vectorStoreId = existingStore.id;
            } else {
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
                  body: JSON.stringify({ name: vectorStoreName }),
                }
              );

              if (createResponse.ok) {
                const newStore = await createResponse.json();
                vectorStoreId = newStore.id;
              }
            }
          }

          // Attach file to vector store if we have one
          if (vectorStoreId) {
            await fetch(
              `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${openAIApiKey}`,
                  "OpenAI-Beta": "assistants=v2",
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ file_id: data.id }),
              }
            );
          }
        } catch (vectorError: unknown) {
          const errorMessage =
            vectorError instanceof Error
              ? vectorError.message
              : String(vectorError);
          console.log(
            `[DEBUG] Vector store processing failed for text file: ${errorMessage}`
          );
        }
      }

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "deleteFile") {
      const { fileId } = body;

      if (!fileId) {
        return new Response(JSON.stringify({ error: "File ID is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      try {
        const deleteResponse = await fetch(
          `https://api.openai.com/v1/files/${fileId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${openAIApiKey}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!deleteResponse.ok) {
          // Handle 404 Not Found gracefully
          if (deleteResponse.status === 404) {
            return new Response(
              JSON.stringify({
                deleted: true,
                id: fileId,
                message: "File not found. It may have been already deleted.",
              }),
              {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }

          const error = await deleteResponse.json();
          throw new Error(
            `OpenAI API error: ${deleteResponse.status} - ${
              error.error?.message || "Unknown error"
            }`
          );
        }

        const data = await deleteResponse.json();
        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (error) {
        console.error("[ERROR] Error deleting file:", error);
        throw error;
      }
    }

    if (action === "listFiles") {
      const { purpose } = body;

      let url = "https://api.openai.com/v1/files";
      if (purpose) {
        url += `?purpose=${purpose}`;
      }

      const listResponse = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "Content-Type": "application/json",
        },
      });

      if (!listResponse.ok) {
        const error = await listResponse.json();
        throw new Error(
          `OpenAI API error: ${listResponse.status} - ${
            error.error?.message || "Unknown error"
          }`
        );
      }

      const data = await listResponse.json();
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "listFilesInVectorStore") {
      const { vectorStoreId } = body;

      if (!vectorStoreId) {
        return new Response(
          JSON.stringify({ error: "Vector store ID is required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      try {
        const listResponse = await fetch(
          `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${openAIApiKey}`,
              "OpenAI-Beta": "assistants=v2",
              "Content-Type": "application/json",
            },
          }
        );

        if (!listResponse.ok) {
          // Handle 403 errors gracefully for file listing
          if (listResponse.status === 403) {
            console.log(
              `[DEBUG] File listing not permitted for vector store ${vectorStoreId}`
            );
            return new Response(
              JSON.stringify({
                object: "list",
                data: [],
                has_more: false,
                message: "File listing not permitted",
              }),
              {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }

          const error = await listResponse.json();
          throw new Error(
            `OpenAI API error: ${listResponse.status} - ${
              error.error?.message || "Unknown error"
            }`
          );
        }

        const data = await listResponse.json();
        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (error: unknown) {
        console.error("[ERROR] Error listing files in vector store:", error);
        const errorMessage =
          error instanceof Error ? error.message : String(error);

        // Return empty list on error to prevent breaking the UI
        return new Response(
          JSON.stringify({
            object: "list",
            data: [],
            has_more: false,
            error: errorMessage,
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    if (action === "listAgentFiles") {
      const { agent_id, organization_id } = body;

      if (!agent_id || !organization_id) {
        return new Response(
          JSON.stringify({
            error: "Agent ID and Organization ID are required",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      try {
        const vectorStoreName = `agent-files-${agent_id}`;
        let vectorStoreId = null;

        // Try to find the agent's vector store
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
            (store: any) => store.name === vectorStoreName
          );

          if (existingStore) {
            vectorStoreId = existingStore.id;
          }
        }

        if (vectorStoreId) {
          // List files in the agent's vector store
          const filesResponse = await fetch(
            `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
            {
              method: "GET",
              headers: {
                Authorization: `Bearer ${openAIApiKey}`,
                "OpenAI-Beta": "assistants=v2",
                "Content-Type": "application/json",
              },
            }
          );

          if (filesResponse.ok) {
            const filesData = await filesResponse.json();
            return new Response(
              JSON.stringify({
                agent_id,
                organization_id,
                vector_store_id: vectorStoreId,
                files: filesData.data,
              }),
              {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }
        }

        // Fallback: return empty list
        return new Response(
          JSON.stringify({
            agent_id,
            organization_id,
            files: [],
            message: "No agent vector store found or files could not be listed",
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      } catch (error: unknown) {
        console.error("[ERROR] Error listing agent files:", error);
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        return new Response(
          JSON.stringify({
            agent_id,
            organization_id,
            files: [],
            error: errorMessage,
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    if (action === "transferFile") {
      const { file_id, target_agent_id, source_agent_id, organization_id } =
        body;

      if (!file_id || !target_agent_id || !organization_id) {
        return new Response(
          JSON.stringify({
            error: "File ID, Target Agent ID, and Organization ID are required",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // This is a placeholder - in a real implementation, this would handle
      // moving files between vector stores
      return new Response(
        JSON.stringify({
          success: true,
          file_id,
          target_agent_id,
          source_agent_id,
          organization_id,
          message: "File transfer functionality not yet implemented",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (action === "processLinkForAI") {
      const { url, linkId, title, description, organizationId, agentId, pages, isRecrawl } = body;

      if (!url || !linkId || !title || !organizationId) {
        return new Response(
          JSON.stringify({ 
            error: "URL, link ID, title, and organization ID are required" 
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      try {
        console.log(`[DEBUG] ${isRecrawl ? 'Recrawling' : 'Processing'} link for AI: ${url} (${pages || 1} pages)`);
        
        // If recrawl, get the old file ID first
        let oldFileId = null;
        if (isRecrawl) {
          const supabaseUrl = Deno.env.get("SUPABASE_URL");
          const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
          
          if (supabaseUrl && supabaseServiceKey) {
            const supabase = createClient(supabaseUrl, supabaseServiceKey);
            const { data: existingItem } = await supabase
              .from("knowledge_items")
              .select("ai_file_id")
              .eq("id", linkId)
              .single();
            
            oldFileId = existingItem?.ai_file_id;
            console.log(`[DEBUG] Found old file ID for recrawl: ${oldFileId}`);
          }
        }
        
        // Step 1: Crawl the website and store content in DB
        const crawlResult = await processLinkContent({
          url,
          linkId,
          title,
          description,
          organizationId,
          agentId,
          pages: pages || 1
        });

        if (!crawlResult.success || !crawlResult.content) {
          console.error(`[DEBUG] Link crawling failed: ${crawlResult.error}`);
          return new Response(
            JSON.stringify({
              success: false,
              error: crawlResult.error,
              stage: crawlResult.stage
            }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        console.log(`[DEBUG] Link ${isRecrawl ? 'recrawled' : 'crawled'} successfully, content length: ${crawlResult.content.length}`);

        // Step 2: Create combined content for OpenAI (title + description + content)
        const combinedContent = `${title}\n\n${description ? description + '\n\n' : ''}${crawlResult.content}`;
        const filename = `link_${linkId}_${Date.now()}.txt`;

        // Step 3: Upload text content to OpenAI using existing logic
        const textBlob = new Blob([combinedContent], { type: "text/plain" });
        const formData = new FormData();
        formData.append("file", new File([textBlob], filename, { type: "text/plain" }));
        formData.append("purpose", "assistants");

        console.log(`[DEBUG] Uploading combined content to OpenAI as ${filename}`);

        const uploadResponse = await fetch("https://api.openai.com/v1/files", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
          },
          body: formData,
        });

        if (!uploadResponse.ok) {
          const error = await uploadResponse.json();
          console.error(`[DEBUG] OpenAI upload error:`, error);
          return new Response(
            JSON.stringify({
              success: false,
              error: `OpenAI error: ${error.error?.message || "Upload failed"}`,
              stage: "PROCESSING"
            }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        const fileData = await uploadResponse.json();
        console.log(`[DEBUG] File uploaded to OpenAI: ${fileData.id}`);

        // Step 4: Attach to appropriate vector store using existing logic
        const vectorStoreName = agentId 
          ? `agent-files-${agentId}`
          : `org-files-${organizationId}`;

        // Get or create vector store
        let vectorStoreId = null;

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
            (store: any) => store.name === vectorStoreName
          );

          if (existingStore) {
            vectorStoreId = existingStore.id;
          } else {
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
                body: JSON.stringify({ name: vectorStoreName }),
              }
            );

            if (createResponse.ok) {
              const newStore = await createResponse.json();
              vectorStoreId = newStore.id;
            }
          }
        }

        if (!vectorStoreId) {
          console.error(`[DEBUG] Failed to get or create vector store`);
          return new Response(
            JSON.stringify({
              success: false,
              error: "Failed to get or create vector store",
              stage: "FINALIZING"
            }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        // Step 5: Attach file to vector store
        const attachResponse = await fetch(
          `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openAIApiKey}`,
              "OpenAI-Beta": "assistants=v2",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ file_id: fileData.id }),
          }
        );

        if (!attachResponse.ok) {
          const error = await attachResponse.json();
          console.error(`[DEBUG] Failed to attach file to vector store:`, error);
          return new Response(
            JSON.stringify({
              success: false,
              error: "Failed to attach file to vector store",
              stage: "FINALIZING"
            }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        // Step 6: Update database with AI processing status
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

        if (supabaseUrl && supabaseServiceKey) {
          try {
            const supabase = createClient(supabaseUrl, supabaseServiceKey);
            const { error: updateError } = await supabase
              .from("knowledge_items")
              .update({
                ai_processed: true,
                ai_file_id: fileData.id,
                updated_at: new Date().toISOString(),
              })
              .eq("id", linkId);

            if (updateError) {
              console.error(`[DEBUG] Failed to update AI processing status:`, updateError);
              // Continue anyway since the file is already uploaded and attached
            } else {
              console.log(`[DEBUG] Updated knowledge item with AI file ID: ${fileData.id}`);
            }

            // Step 7: If recrawl and we have an old file ID, delete the old OpenAI file
            if (isRecrawl && oldFileId && oldFileId !== fileData.id) {
              console.log(`[DEBUG] Deleting old OpenAI file: ${oldFileId}`);
              try {
                const deleteResponse = await fetch(`https://api.openai.com/v1/files/${oldFileId}`, {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${openAIApiKey}`,
                  },
                });

                if (deleteResponse.ok) {
                  console.log(`[DEBUG] Successfully deleted old OpenAI file: ${oldFileId}`);
                } else {
                  const deleteError = await deleteResponse.json();
                  console.error(`[DEBUG] Failed to delete old OpenAI file:`, deleteError);
                  // Don't fail the whole operation for this
                }
              } catch (deleteError) {
                console.error(`[DEBUG] Error deleting old OpenAI file:`, deleteError);
                // Don't fail the whole operation for this
              }
            }

          } catch (dbError) {
            console.error(`[DEBUG] Database error:`, dbError);
            // Continue anyway - file was uploaded successfully
          }
        }

        console.log(`[DEBUG] Link processed successfully for AI: ${fileData.id}`);
        return new Response(
          JSON.stringify({
            success: true,
            fileId: fileData.id,
            stage: "COMPLETED"
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );

      } catch (error) {
        console.error("[ERROR] Error processing link for AI:", error);
        return new Response(
          JSON.stringify({
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
            stage: "ERROR"
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[ERROR] Error in file-service:", error);

    const errorResponse = {
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString(),
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
