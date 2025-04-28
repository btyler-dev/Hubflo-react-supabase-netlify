import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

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

serve(async (req) => {
  // Log the request host and URL for debugging
  console.log(
    "[agent-service] Host:",
    req.headers.get("host"),
    "URL:",
    req.url
  );

  if (req.method === "OPTIONS") {
    console.log("[agent-service] OPTIONS preflight");
    return new Response(null, { headers: corsHeaders });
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
      console.error("[agent-service] Invalid JSON body", e);
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: corsHeaders,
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

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    console.error("[agent-service] Missing Supabase credentials");
    return new Response(
      JSON.stringify({ error: "Missing Supabase credentials" }),
      { status: 500, headers: corsHeaders }
    );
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
      `fts=fts.%40%40.plainto_tsquery.english.${encodeURIComponent(search)}`
    );
  }
  if (filters.length > 0) {
    query += "&" + filters.join("&");
  }

  console.log("[agent-service] Supabase query URL:", query);

  // Fetch from Supabase
  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    ...corsHeaders,
  };
  let { data, error } = { data: null, error: null };
  try {
    const res = await fetch(query, { headers });
    console.log("[agent-service] Supabase response status:", res.status);
    if (!res.ok) {
      const errorText = await res.text();
      console.error("[agent-service] Supabase error response:", errorText);
      // Always return CORS headers on error
      return new Response(JSON.stringify({ error: errorText }), {
        status: res.status,
        headers: corsHeaders,
      });
    }
    data = await res.json();
    console.log(
      "[agent-service] Supabase data count:",
      Array.isArray(data) ? data.length : typeof data
    );
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
    console.error("[agent-service] Fetch error:", error);
    // Always return CORS headers on error
    return new Response(JSON.stringify({ error }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  if (error) {
    console.error("[agent-service] Returning error to client:", error);
    return new Response(JSON.stringify({ error }), {
      status: 500,
      headers: corsHeaders,
    });
  }

  console.log(
    "[agent-service] Returning data to client, count:",
    Array.isArray(data) ? data.length : typeof data
  );
  return new Response(JSON.stringify({ data }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
