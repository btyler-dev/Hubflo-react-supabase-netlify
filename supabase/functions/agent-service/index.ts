import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

// NOTE: The correct public URL for this function is:
//   https://<project-ref>.functions.supabase.co/agent-service
// NOT the main supabase.co domain!

// Usage:
// GET / (all agents)
// GET /?is_template=true (only templates)
// GET /?search=keyword (full text search: title, category, description)
// GET /?category=SomeCategory (filter by category)
//
// Query params can be combined.
//
// If ?search= is provided, uses Postgres full text search on the fts column.
//
// DELETE with JSON body: { "id": "agent_id", "organization_id": "org_id" }
// - Deletes the agent with the specified ID if it belongs to the organization
// - Returns { success: true } or { error: "message" }

serve(async (req) => {
  // Log the request host and URL for debugging
  console.log(
    "[agent-service] Host:",
    req.headers.get("host"),
    "URL:",
    req.url,
    "Method:",
    req.method,
  );

  if (req.method === "OPTIONS") {
    console.log("[agent-service] OPTIONS preflight");
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    return errorResponse({
      fileName: "agent-service/index.ts",
      functionName: "handler",
      status: 500,
      details: "Missing Supabase credentials",
    });
  }

  // Handle DELETE request for agent deletion
  if (req.method === "DELETE") {
    try {
      const body = await req.json();
      const { id, organization_id } = body;

      if (!id) {
        return errorResponse({
          fileName: "agent-service/index.ts",
          functionName: "handler",
          status: 400,
          details: "Agent ID is required",
        });
      }

      if (!organization_id) {
        return errorResponse({
          fileName: "agent-service/index.ts",
          functionName: "handler",
          status: 400,
          details: "Organization ID is required",
        });
      }

      console.log(
        `[agent-service] Deleting agent ID: ${id} for organization: ${organization_id}`,
      );

      // First verify the agent belongs to the organization to ensure proper authorization
      const verifyUrl = `${supabaseUrl}/rest/v1/agents?id=eq.${encodeURIComponent(
        id,
      )}&organization_id=eq.${encodeURIComponent(organization_id)}&select=id`;
      const verifyRes = await fetch(verifyUrl, {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      });

      const verifyData = await verifyRes.json();

      if (
        !verifyData ||
        !Array.isArray(verifyData) ||
        verifyData.length === 0
      ) {
        return errorResponse({
          fileName: "agent-service/index.ts",
          functionName: "handler",
          status: 404,
          details:
            "Agent not found or does not belong to the specified organization",
        });
      }

      // Proceed with deletion since we verified the agent belongs to the organization
      const deleteUrl = `${supabaseUrl}/rest/v1/agents?id=eq.${encodeURIComponent(
        id,
      )}`;
      const deleteRes = await fetch(deleteUrl, {
        method: "DELETE",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      });

      if (!deleteRes.ok) {
        const errorText = await deleteRes.text();
        return errorResponse({
          fileName: "agent-service/index.ts",
          functionName: "handler",
          status: deleteRes.status,
          details: errorText,
        });
      }

      console.log(`[agent-service] Successfully deleted agent ID: ${id}`);
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (error) {
      return errorResponse({
        fileName: "agent-service/index.ts",
        functionName: "handler",
        status: 500,
        details: error,
      });
    }
  }

  let isTemplate, search, category;
  if (req.method === "POST") {
    try {
      const body = await req.json();
      isTemplate = body.is_template;
      search = body.search;
      category = body.category;
      console.log("[agent-service] Received POST body:", {
        isTemplate,
        search,
        category,
      });
    } catch (e) {
      return errorResponse({
        fileName: "agent-service/index.ts",
        functionName: "handler",
        status: 400,
        details: "Invalid JSON body",
      });
    }
  } else {
    // fallback for GET with query params if you want to support both
    const url = new URL(req.url);
    isTemplate = url.searchParams.get("is_template");
    search = url.searchParams.get("search");
    category = url.searchParams.get("category");
    console.log("[agent-service] Received GET params:", {
      isTemplate,
      search,
      category,
    });
  }

  // Build query
  let query = `${supabaseUrl}/rest/v1/agents?select=*`;
  const filters: string[] = [];
  if (isTemplate !== undefined && isTemplate !== null) {
    filters.push(`is_template=eq.${isTemplate}`);
  }
  if (category) {
    filters.push(`category=ilike.*${encodeURIComponent(category)}*`);
  }
  if (search) {
    filters.push(
      `fts=fts.%40%40.plainto_tsquery.english.${encodeURIComponent(search)}`,
    );
  }
  if (filters.length > 0) {
    query += "&" + filters.join("&");
  }

  console.log("[agent-service] Supabase query URL:", query);

  // Fetch from Supabase
  let { data, error } = { data: null, error: null };
  try {
    const res = await fetch(query, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });
    console.log("[agent-service] Supabase response status:", res.status);
    if (!res.ok) {
      const errorText = await res.text();
      return errorResponse({
        fileName: "agent-service/index.ts",
        functionName: "handler",
        status: res.status,
        details: errorText,
      });
    }
    data = await res.json();
    console.log(
      "[agent-service] Supabase data count:",
      Array.isArray(data) ? data.length : typeof data,
    );
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
    console.error("[agent-service] Fetch error:", error);
    return errorResponse({
      fileName: "agent-service/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }

  if (error) {
    console.error("[agent-service] Returning error to client:", error);
    return errorResponse({
      fileName: "agent-service/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }

  console.log(
    "[agent-service] Returning data to client, count:",
    Array.isArray(data) ? data.length : typeof data,
  );
  return new Response(JSON.stringify({ data }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
