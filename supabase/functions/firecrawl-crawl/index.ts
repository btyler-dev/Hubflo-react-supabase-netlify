import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const FIRECRAWL_API_URL = "https://api.firecrawl.dev/v1/crawl";

interface RequestBody {
  url: string;
  limit?: number;
  scrapeOptions?: {
    timeout?: number;
    formats?: string[];
    removeBase64Images?: boolean;
    onlyMainContent?: boolean;
    blockAds?: boolean;
    waitFor?: number;
    mobile?: boolean;
  };
  linkId: string;
  organizationId: string;
  agentId?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    console.log("Received request to firecrawl-crawl");
    
    // Parse request body
    let body: RequestBody;
    try {
      body = await req.json() as RequestBody;
      console.log("Request body:", JSON.stringify(body));
    } catch (e) {
      console.error("Failed to parse request body:", e);
      return new Response(
        JSON.stringify({ success: false, error: "Invalid request body" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    // Use the provided limit or default to 10
    const { url, limit = 10, scrapeOptions, linkId, organizationId, agentId } = body;
    
    if (!url) {
      console.error("URL is missing in request");
      return new Response(
        JSON.stringify({ success: false, error: "URL is required" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    if (!linkId || !organizationId) {
      console.error("linkId or organizationId is missing in request");
      return new Response(
        JSON.stringify({ success: false, error: "linkId and organizationId are required" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const apiKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!apiKey) {
      console.error("Firecrawl API key not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Firecrawl API key not configured" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    // Get Supabase URL for webhook
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl) {
      console.error("Supabase URL not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Supabase URL not configured" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    console.log(`Making crawl request to Firecrawl API for URL: ${url} with limit: ${limit}`);
    
    const firecrawlPayload = {
      url,
      limit,
      scrapeOptions: scrapeOptions || {
        formats: ['markdown']
      },
      webhook: {
        url: `${supabaseUrl}/functions/v1/firecrawl-webhook`,
        events: ["completed", "failed"],
        headers: {
          "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          "Content-Type": "application/json"
        },
        metadata: {
          linkId,
          organizationId,
          ...(agentId && { agentId })
        }
      }
    };
    
    console.log("Payload being sent to Firecrawl API:", JSON.stringify(firecrawlPayload, null, 2));
    
    const response = await fetch(FIRECRAWL_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(firecrawlPayload)
    });

    const responseText = await response.text();
    console.log(`Firecrawl API response status: ${response.status}`);
    console.log(`Firecrawl API response headers:`, Object.fromEntries(response.headers.entries()));
    console.log(`Firecrawl API response body: ${responseText.substring(0, 500)}${responseText.length > 500 ? '...' : ''}`);

    if (!response.ok) {
      console.error(`Firecrawl API responded with ${response.status}: ${responseText}`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Firecrawl API error: ${response.status} ${response.statusText}`,
          details: responseText 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: response.status }
      );
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse Firecrawl API response:", e);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Failed to parse Firecrawl API response",
          rawResponse: responseText.substring(0, 1000)
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }
    
    console.log("Firecrawl API response processed successfully");
    
    return new Response(
      JSON.stringify(data),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error in firecrawl-crawl:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "An unexpected error occurred" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
