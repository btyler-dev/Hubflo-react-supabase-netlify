
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const FIRECRAWL_API_URL = "https://api.firecrawl.dev/v1";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    console.log("Received request to firecrawl-status");
    
    // Extract the crawl ID from the URL path
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const crawlId = pathParts[pathParts.length - 1];
    
    if (!crawlId) {
      console.error("Crawl ID is missing in request");
      return new Response(
        JSON.stringify({ success: false, error: "Crawl ID is required" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    console.log(`Checking status for crawl ID: ${crawlId}`);

    const apiKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!apiKey) {
      console.error("Firecrawl API key not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Firecrawl API key not configured" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    const response = await fetch(`${FIRECRAWL_API_URL}/crawl/${crawlId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      }
    });

    const responseText = await response.text();
    console.log(`Firecrawl status API response status: ${response.status}`);
    console.log(`Firecrawl status API response body: ${responseText.substring(0, 500)}${responseText.length > 500 ? '...' : ''}`);

    if (!response.ok) {
      console.error(`Firecrawl status API responded with ${response.status}: ${responseText}`);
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
      // Add success flag to make it consistent with our API responses
      data.success = true;
    } catch (e) {
      console.error("Failed to parse Firecrawl status API response:", e);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Failed to parse Firecrawl status API response",
          rawResponse: responseText.substring(0, 1000)
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }
    
    console.log("Firecrawl status API response processed successfully");
    
    return new Response(
      JSON.stringify(data),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error in firecrawl-status:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "An unexpected error occurred" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
