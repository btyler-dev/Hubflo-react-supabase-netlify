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
