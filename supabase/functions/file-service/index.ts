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

    // Log the request information
    console.log(`[DEBUG] Processing ${req.method} request to ${req.url}`);
    console.log(`[DEBUG] Content-Type: ${req.headers.get("content-type")}`);

    // Handle file upload
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File;
      const purpose = (formData.get("purpose") as string) || "assistants";
      const sourceType = (formData.get("source_type") as string) || null; // Get source type if provided

      // OpenAI Files API doesn't accept metadata parameter
      // So we ignore it even if it's sent from the client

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
        }, source: ${sourceType || "unknown"}`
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

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Handle JSON requests for vector store operations
    let body;
    try {
      body = await req.json();
      console.log(`[DEBUG] Request body action: ${body.action}`);
    } catch (parseError) {
      console.error("[ERROR] Failed to parse request JSON:", parseError);

      // Try to log the raw request body to help with debugging
      try {
        const rawText = await req.text();
        console.error(
          `[ERROR] Raw request body (first 500 chars): ${rawText.substring(0, 500)}`
        );
        if (rawText.startsWith("<!DOCTYPE") || rawText.startsWith("<html")) {
          console.error(
            "[ERROR] Received HTML response instead of JSON. This may indicate a network error, proxy issue, or auth problem."
          );
        }
      } catch (textError) {
        console.error("[ERROR] Could not read raw request body:", textError);
      }

      return new Response(
        JSON.stringify({
          error: "Invalid JSON in request body",
          details: parseError.message,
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

        console.log(
          `[DEBUG] Vector stores list response status: ${listResponse.status}`
        );

        if (listResponse.ok) {
          let vectorStores;
          try {
            vectorStores = await listResponse.json();
          } catch (jsonError) {
            console.error(
              "[ERROR] Failed to parse vector stores response:",
              jsonError
            );
            const rawText = await listResponse.text();
            console.error(
              `[ERROR] Raw response (first 500 chars): ${rawText.substring(0, 500)}`
            );
            throw new Error(
              `Failed to parse vector stores response: ${jsonError.message}`
            );
          }

          const existingStore = vectorStores.data?.find(
            (store) => store.name === name
          );

          if (existingStore) {
            console.log(
              `[DEBUG] Found existing vector store: ${existingStore.id}`
            );
            return new Response(JSON.stringify(existingStore), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        } else {
          // Log error details for non-OK responses
          let errorData;
          try {
            errorData = await listResponse.json();
            console.error(`[ERROR] Vector stores list error:`, errorData);
          } catch (jsonError) {
            const rawText = await listResponse.text();
            console.error(
              `[ERROR] Vector stores list error (raw): ${rawText.substring(0, 500)}`
            );
          }
          // Continue to create a new store even if listing fails
        }
      } catch (fetchError) {
        console.error("[ERROR] Error fetching vector stores:", fetchError);
        // Continue to create a new store even if listing fails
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

        console.log(
          `[DEBUG] Create vector store response status: ${createResponse.status}`
        );

        if (!createResponse.ok) {
          let error;
          try {
            error = await createResponse.json();
            console.error(`[ERROR] Create vector store error:`, error);
          } catch (jsonError) {
            const rawText = await createResponse.text();
            console.error(
              `[ERROR] Create vector store error (raw): ${rawText.substring(0, 500)}`
            );
            throw new Error(
              `OpenAI API error: ${createResponse.status} - Raw response parse failed`
            );
          }

          throw new Error(
            `OpenAI API error: ${createResponse.status} - ${
              error.error?.message || "Unknown error"
            }`
          );
        }

        let data;
        try {
          data = await createResponse.json();
          console.log(`[DEBUG] Vector store created: ${data.id}`);
        } catch (jsonError) {
          console.error(
            "[ERROR] Failed to parse create vector store response:",
            jsonError
          );
          const rawText = await createResponse.text();
          console.error(
            `[ERROR] Raw response (first 500 chars): ${rawText.substring(0, 500)}`
          );
          throw new Error(
            `Failed to parse create vector store response: ${jsonError.message}`
          );
        }

        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (createError) {
        console.error("[ERROR] Error creating vector store:", createError);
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

      // Attach file to vector store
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

        console.log(
          `[DEBUG] Attach file response status: ${attachResponse.status}`
        );

        if (!attachResponse.ok) {
          let error;
          try {
            error = await attachResponse.json();
            console.error(`[ERROR] Attach file error:`, error);
          } catch (jsonError) {
            const rawText = await attachResponse.text();
            console.error(
              `[ERROR] Attach file error (raw): ${rawText.substring(0, 500)}`
            );
            throw new Error(
              `OpenAI API error: ${attachResponse.status} - Raw response parse failed`
            );
          }

          throw new Error(
            `OpenAI API error: ${attachResponse.status} - ${
              error.error?.message || "Unknown error"
            }`
          );
        }

        let data;
        try {
          data = await attachResponse.json();
          console.log(`[DEBUG] File attached successfully: ${fileId}`);
        } catch (jsonError) {
          console.error(
            "[ERROR] Failed to parse attach file response:",
            jsonError
          );
          const rawText = await attachResponse.text();
          console.error(
            `[ERROR] Raw response (first 500 chars): ${rawText.substring(0, 500)}`
          );
          throw new Error(
            `Failed to parse attach file response: ${jsonError.message}`
          );
        }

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

    // Add new action: uploadTextAsFile - utility to create text files on the fly
    if (action === "uploadTextAsFile") {
      const { content, filename } = body;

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

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Add new action: deleteFile to remove a file from OpenAI
    if (action === "deleteFile") {
      const { fileId } = body;
      console.log("=== FILE DELETION REQUEST ===");
      console.log(`Attempting to delete file with ID: "${fileId}"`);
      console.log(`File ID type: ${typeof fileId}`);
      console.log(`File ID length: ${fileId?.length || 0}`);

      if (!fileId) {
        return new Response(JSON.stringify({ error: "File ID is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // First, check if the file exists
      try {
        console.log("Step 1: Checking if file exists in OpenAI");
        const checkResponse = await fetch("https://api.openai.com/v1/files", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
            "Content-Type": "application/json",
          },
        });

        let fileExists = false;
        if (checkResponse.ok) {
          const filesData = await checkResponse.json();
          console.log(
            `Found ${filesData.data?.length || 0} files in OpenAI account`
          );

          fileExists =
            filesData.data?.some((file) => file.id === fileId) || false;

          if (fileExists) {
            console.log(
              `✅ File with ID "${fileId}" found in OpenAI files list`
            );
          } else {
            console.log(
              `❌ File with ID "${fileId}" NOT found in OpenAI files list`
            );
            console.log("Files in account:");
            filesData.data?.forEach((file, index) => {
              console.log(
                `${index + 1}. ID: ${file.id}, Name: ${file.filename}`
              );
            });

            // Return success for idempotency
            return new Response(
              JSON.stringify({
                deleted: true,
                id: fileId,
                message: "File not found. It may have been already deleted.",
                debug_info: {
                  file_id: fileId,
                  found_files_count: filesData.data?.length || 0,
                },
              }),
              {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }
        } else {
          console.log(
            `⚠️ Failed to check files list: ${checkResponse.status} ${checkResponse.statusText}`
          );
          const errorBody = await checkResponse.text();
          console.log(`Error response: ${errorBody}`);
        }
      } catch (checkError) {
        console.error("❌ Error checking file existence:", checkError);
        // Continue with deletion attempt even if check fails
      }

      // Delete file from OpenAI
      try {
        console.log(
          `Step 2: Sending DELETE request to OpenAI for file "${fileId}"`
        );
        console.log(`DELETE URL: https://api.openai.com/v1/files/${fileId}`);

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

        console.log(
          `Delete response status: ${deleteResponse.status} ${deleteResponse.statusText}`
        );

        if (!deleteResponse.ok) {
          // Handle 404 Not Found gracefully
          if (deleteResponse.status === 404) {
            console.log(
              `❌ File "${fileId}" not found during deletion request (404)`
            );
            const errorBody = await deleteResponse.text();
            console.log(`Error response: ${errorBody}`);

            return new Response(
              JSON.stringify({
                deleted: true,
                id: fileId,
                message: "File not found. It may have been already deleted.",
                debug_info: {
                  status: deleteResponse.status,
                  error_response: errorBody,
                },
              }),
              {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }

          const errorBody = await deleteResponse.text();
          console.log(`❌ Error response from OpenAI: ${errorBody}`);

          let error;
          try {
            error = JSON.parse(errorBody);
          } catch {
            error = { error: { message: errorBody } };
          }

          throw new Error(
            `OpenAI API error: ${deleteResponse.status} - ${
              error.error?.message || "Unknown error"
            }`
          );
        }

        const data = await deleteResponse.json();
        console.log(`✅ File deleted successfully: ${JSON.stringify(data)}`);

        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (error) {
        console.error("❌ Error in deletion process:", error);

        // If the error is about the file not being found, treat it as a success
        if (error instanceof Error && error.message.includes("404")) {
          console.log("Handling 404 error as success (file already deleted)");
          return new Response(
            JSON.stringify({
              deleted: true,
              id: fileId,
              message: "File not found. It may have been already deleted.",
              debug_info: {
                error_message: error.message,
              },
            }),
            {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }

        throw error;
      }
    }

    // Add new action: listFiles to get all files from OpenAI
    if (action === "listFiles") {
      const { purpose } = body;

      let url = "https://api.openai.com/v1/files";
      if (purpose) {
        url += `?purpose=${purpose}`;
      }

      console.log(
        `Listing files from OpenAI${purpose ? ` with purpose ${purpose}` : ""}`
      );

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

    // Add new action: listFilesInVectorStore to get all files attached to a vector store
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

      console.log(`Listing files in vector store ${vectorStoreId}`);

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

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[ERROR] Error in file-service:", error);

    // Provide detailed error information that's helpful for debugging
    const errorResponse = {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace available",
      timestamp: new Date().toISOString(),
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
