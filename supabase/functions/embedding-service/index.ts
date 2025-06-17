import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

// Usage:
// POST /embedding-service
// Body: { action: "upsert", id: "uuid", text: "content", meta: { ... } }
// Body: { action: "query", text: "query", k: 5, organization_id?: "uuid" }
// Body: { action: "delete", id: "uuid" }

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get OpenAI and Supabase credentials
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!openAIApiKey || !supabaseUrl || !supabaseKey) {
      return errorResponse({
        fileName: "embedding-service/index.ts",
        functionName: "handler",
        status: 500,
        details: "Missing required environment variables",
      });
    }

    // Parse request body
    const body = await req.json();
    const { action } = body;

    console.log(`[embedding-service] Handling ${action} request`);

    // Handle different actions
    if (action === "upsert") {
      const { id, text, meta, vector } = body;

      // Validate required fields
      if (!id || !text || !meta) {
        return errorResponse({
          fileName: "embedding-service/index.ts",
          functionName: "handler",
          status: 400,
          details: "Missing required fields",
        });
      }

      // Generate embedding if not provided
      const embedding =
        vector || (await getOpenAIEmbedding(text, openAIApiKey));

      // Insert into database
      const response = await fetch(`${supabaseUrl}/rest/v1/embeddings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=minimal",
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          id,
          content: text,
          document_type: meta.document_type,
          source: meta.source,
          organization_id: meta.organization_id,
          embedding,
          model: meta.model || "text-embedding-3-small",
        }),
      });

      if (!response.ok) {
        throw new Error(`Database error: ${response.statusText}`);
      }

      return new Response(JSON.stringify({ success: true, id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "query") {
      const { text, k = 5, organization_id, vector } = body;

      // Validate required fields
      if (!text && !vector) {
        return errorResponse({
          fileName: "embedding-service/index.ts",
          functionName: "handler",
          status: 400,
          details: "Missing query text or vector",
        });
      }

      // Generate embedding if not provided
      const queryVector =
        vector || (await getOpenAIEmbedding(text, openAIApiKey));

      // Call match_documents RPC
      const response = await fetch(
        `${supabaseUrl}/rest/v1/rpc/match_documents`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            query_embedding: queryVector,
            match_threshold: 0.7,
            match_count: k,
            organization_filter: organization_id,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`Query error: ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`[embedding-service] Query found ${data.length} results`);

      return new Response(JSON.stringify({ data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      const { id } = body;

      // Validate required fields
      if (!id) {
        return errorResponse({
          fileName: "embedding-service/index.ts",
          functionName: "handler",
          status: 400,
          details: "Missing ID",
        });
      }

      // Delete from database
      const response = await fetch(
        `${supabaseUrl}/rest/v1/embeddings?id=eq.${id}`,
        {
          method: "DELETE",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`Delete error: ${response.statusText}`);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return errorResponse({
      fileName: "embedding-service/index.ts",
      functionName: "handler",
      status: 400,
      details: "Invalid action",
    });
  } catch (error) {
    return errorResponse({
      fileName: "embedding-service/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});

/**
 * Generates embedding vector using OpenAI API
 */
async function getOpenAIEmbedding(
  text: string,
  apiKey: string,
): Promise<number[]> {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(
      `OpenAI API error: ${response.status} - ${
        error.error?.message || "Unknown error"
      }`,
    );
  }

  const data = await response.json();
  return data.data[0].embedding;
}
