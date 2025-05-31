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
      const purpose = (formData.get("purpose") as string) || "user_data";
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

      // Log detailed file information from OpenAI response
      console.log(`[DEBUG] OpenAI file upload response:`, {
        id: data.id,
        filename: data.filename,
        bytes: data.bytes,
        purpose: data.purpose,
        created_at: data.created_at,
        object: data.object
      });
      
      // Check for potential empty file
      if (data.bytes === 0 || data.bytes === undefined) {
        console.log(`[WARNING] File appears to be empty! Bytes: ${data.bytes}`);
      } else {
        console.log(`[DEBUG] File size verified: ${data.bytes} bytes (${(data.bytes / 1024).toFixed(2)} KB)`);
      }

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

            // Store mapping in database for existing store
            try {
              const supabaseUrl = Deno.env.get("SUPABASE_URL");
              const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
              
              if (supabaseUrl && supabaseServiceKey) {
                const supabase = createClient(supabaseUrl, supabaseServiceKey);
                
                // Extract organization ID from name (e.g., "org-files-123")
                const orgIdMatch = name.match(/org-files-(.+)/);
                if (orgIdMatch) {
                  const organizationId = orgIdMatch[1];
                  
                  // Check if mapping already exists
                  const { data: existingMapping } = await supabase
                    .from("vector_store_mappings")
                    .select("id")
                    .eq("organization_id", organizationId)
                    .is("agent_id", null)
                    .eq("vector_store_id", existingStore.id)
                    .single();

                  if (!existingMapping) {
                    console.log(`[DEBUG] Storing vector store mapping for organization: ${organizationId}`);
                    const { error: insertError } = await supabase
                      .from("vector_store_mappings")
                      .insert({
                        organization_id: organizationId,
                        agent_id: null,
                        vector_store_id: existingStore.id,
                        created_at: new Date().toISOString(),
                      });

                    if (insertError) {
                      console.error(`[DEBUG] Failed to store vector store mapping:`, insertError);
                    } else {
                      console.log(`[DEBUG] Vector store mapping stored successfully`);
                    }
                  }
                }
              }
            } catch (mappingError) {
              console.error(`[DEBUG] Error storing vector store mapping:`, mappingError);
              // Continue anyway - the vector store itself is working
            }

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

        // Store mapping in database for new store
        try {
          const supabaseUrl = Deno.env.get("SUPABASE_URL");
          const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
          
          if (supabaseUrl && supabaseServiceKey) {
            const supabase = createClient(supabaseUrl, supabaseServiceKey);
            
            // Extract organization ID from name (e.g., "org-files-123")
            const orgIdMatch = name.match(/org-files-(.+)/);
            if (orgIdMatch) {
              const organizationId = orgIdMatch[1];
              
              console.log(`[DEBUG] Storing vector store mapping for organization: ${organizationId}`);
              const { error: insertError } = await supabase
                .from("vector_store_mappings")
                .insert({
                  organization_id: organizationId,
                  agent_id: null,
                  vector_store_id: data.id,
                  created_at: new Date().toISOString(),
                });

              if (insertError) {
                console.error(`[DEBUG] Failed to store vector store mapping:`, insertError);
              } else {
                console.log(`[DEBUG] Vector store mapping stored successfully`);
              }
            }
          }
        } catch (mappingError) {
          console.error(`[DEBUG] Error storing vector store mapping:`, mappingError);
          // Continue anyway - the vector store itself is working
        }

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

            // Store mapping in database for existing agent store
            try {
              const supabaseUrl = Deno.env.get("SUPABASE_URL");
              const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
              
              if (supabaseUrl && supabaseServiceKey) {
                const supabase = createClient(supabaseUrl, supabaseServiceKey);
                
                // Check if mapping already exists
                const { data: existingMapping } = await supabase
                  .from("vector_store_mappings")
                  .select("id")
                  .eq("organization_id", organizationId)
                  .eq("agent_id", agentId)
                  .eq("vector_store_id", existingStore.id)
                  .single();

                if (!existingMapping) {
                  console.log(`[DEBUG] Storing agent vector store mapping for agent: ${agentId}`);
                  const { error: insertError } = await supabase
                    .from("vector_store_mappings")
                    .insert({
                      organization_id: organizationId,
                      agent_id: agentId,
                      vector_store_id: existingStore.id,
                      created_at: new Date().toISOString(),
                    });

                  if (insertError) {
                    console.error(`[DEBUG] Failed to store agent vector store mapping:`, insertError);
                  } else {
                    console.log(`[DEBUG] Agent vector store mapping stored successfully`);
                  }
                }
              }
            } catch (mappingError) {
              console.error(`[DEBUG] Error storing agent vector store mapping:`, mappingError);
              // Continue anyway - the vector store itself is working
            }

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

        // Store mapping in database for new agent store
        try {
          const supabaseUrl = Deno.env.get("SUPABASE_URL");
          const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
          
          if (supabaseUrl && supabaseServiceKey) {
            const supabase = createClient(supabaseUrl, supabaseServiceKey);
            
            console.log(`[DEBUG] Storing agent vector store mapping for agent: ${agentId}`);
            const { error: insertError } = await supabase
              .from("vector_store_mappings")
              .insert({
                organization_id: organizationId,
                agent_id: agentId,
                vector_store_id: data.id,
                created_at: new Date().toISOString(),
              });

            if (insertError) {
              console.error(`[DEBUG] Failed to store agent vector store mapping:`, insertError);
            } else {
              console.log(`[DEBUG] Agent vector store mapping stored successfully`);
            }
          }
        } catch (mappingError) {
          console.error(`[DEBUG] Error storing agent vector store mapping:`, mappingError);
          // Continue anyway - the vector store itself is working
        }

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
      formData.append("purpose", "user_data");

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

      // Log detailed file information from OpenAI response
      console.log(`[DEBUG] OpenAI text file upload response:`, {
        id: data.id,
        filename: data.filename,
        bytes: data.bytes,
        purpose: data.purpose,
        created_at: data.created_at,
        object: data.object
      });
      
      // Check for potential empty file
      if (data.bytes === 0 || data.bytes === undefined) {
        console.log(`[WARNING] Text file appears to be empty! Bytes: ${data.bytes}`);
      } else {
        console.log(`[DEBUG] Text file size verified: ${data.bytes} bytes (${(data.bytes / 1024).toFixed(2)} KB)`);
      }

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
      const { linkId, organizationId, agentId } = body;

      if (!linkId || !organizationId) {
        return new Response(
          JSON.stringify({ 
            error: "Link ID and organization ID are required" 
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL");
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        
        if (!supabaseUrl || !supabaseServiceKey) {
          throw new Error("Missing Supabase configuration");
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        
        // Get the knowledge item with content
        const { data: existingItem } = await supabase
          .from("knowledge_items")
          .select("content, ai_file_id, title, description, agent_id, url")
          .eq("id", linkId)
          .single();

        // Must have content to process
        if (!existingItem?.content) {
          console.error(`[DEBUG] No content available for processing for link ${linkId}`);
          return new Response(
            JSON.stringify({
              success: false,
              error: "No content available for AI processing",
              stage: "ERROR"
            }),
            {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        console.log(`[DEBUG] Processing content to OpenAI, length: ${existingItem.content.length}`);
        
        // Create combined content for OpenAI
        const combinedContent = `${existingItem.title}\n\n${existingItem.description ? existingItem.description + '\n\n' : ''}${existingItem.content}`;
        const filename = `link_${linkId}_${Date.now()}.txt`;

        // Upload to OpenAI
        const textBlob = new Blob([combinedContent], { type: "text/plain" });
        const formData = new FormData();
        formData.append("file", new File([textBlob], filename, { type: "text/plain" }));
        formData.append("purpose", "user_data");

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
        
        // Log detailed file information from OpenAI response
        console.log(`[DEBUG] OpenAI file upload response (link content):`, {
          id: fileData.id,
          filename: fileData.filename,
          bytes: fileData.bytes,
          purpose: fileData.purpose,
          created_at: fileData.created_at,
          object: fileData.object
        });
        
        // Check for potential empty file
        if (fileData.bytes === 0 || fileData.bytes === undefined) {
          console.log(`[WARNING] Link content file appears to be empty! Bytes: ${fileData.bytes}`);
        } else {
          console.log(`[DEBUG] Link content file size verified: ${fileData.bytes} bytes (${(fileData.bytes / 1024).toFixed(2)} KB)`);
        }
        
        console.log(`[DEBUG] File uploaded to OpenAI: ${fileData.id}`);

        // Now use the same vector store logic as files - call existing actions
        const isAgentSpecific = agentId || existingItem.agent_id;
        let vectorStoreResponse;

        if (isAgentSpecific) {
          // Use createAgentVectorStore action (same as files)
          console.log(`[DEBUG] Creating/finding agent vector store for agent: ${agentId || existingItem.agent_id}`);
          
          const agentVectorStoreResponse = await fetch(req.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": req.headers.get("Authorization") || "",
            },
            body: JSON.stringify({
              action: "createAgentVectorStore",
              agentId: agentId || existingItem.agent_id,
              organizationId
            })
          });

          if (!agentVectorStoreResponse.ok) {
            const error = await agentVectorStoreResponse.json();
            console.error(`[DEBUG] Failed to create/find agent vector store:`, error);
            return new Response(
              JSON.stringify({
                success: false,
                error: "Failed to create/find agent vector store",
                stage: "FINALIZING"
              }),
              {
                status: 400,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }

          vectorStoreResponse = await agentVectorStoreResponse.json();
        } else {
          // Use createVectorStore action (same as files)
          console.log(`[DEBUG] Creating/finding organization vector store`);
          
          const orgVectorStoreResponse = await fetch(req.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": req.headers.get("Authorization") || "",
            },
            body: JSON.stringify({
              action: "createVectorStore",
              name: `org-files-${organizationId}`
            })
          });

          if (!orgVectorStoreResponse.ok) {
            const error = await orgVectorStoreResponse.json();
            console.error(`[DEBUG] Failed to create/find organization vector store:`, error);
            return new Response(
              JSON.stringify({
                success: false,
                error: "Failed to create/find organization vector store",
                stage: "FINALIZING"
              }),
              {
                status: 400,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }

          vectorStoreResponse = await orgVectorStoreResponse.json();
        }

        const vectorStoreId = vectorStoreResponse.id;
        console.log(`[DEBUG] Got vector store ID: ${vectorStoreId}`);

        // Use attachFile action (same as files)
        console.log(`[DEBUG] Attaching file ${fileData.id} to vector store ${vectorStoreId}`);
        
        const attachResponse = await fetch(req.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": req.headers.get("Authorization") || "",
          },
          body: JSON.stringify({
            action: "attachFile",
            vectorStoreId,
            fileId: fileData.id
          })
        });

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

        // Update database with AI processing status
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
