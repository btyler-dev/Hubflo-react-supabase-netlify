import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const FIRECRAWL_API_URL = "https://api.firecrawl.dev/v1/crawl";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const crawlId = pathParts[pathParts.length - 1];
    
    console.log(`Received request to check status for crawl ID: ${crawlId}`);
    
    if (!crawlId) {
      return new Response(
        JSON.stringify({ success: false, error: "Crawl ID is required" }),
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

    console.log(`Checking status with Firecrawl API for crawl ID: ${crawlId}`);
    
    // Call Firecrawl API to get crawl status
    const response = await fetch(`${FIRECRAWL_API_URL}/${crawlId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      }
    });

    const responseText = await response.text();
    console.log(`Firecrawl API response status: ${response.status}`);
    console.log(`Firecrawl API response body: ${responseText.substring(0, 500)}${responseText.length > 500 ? '...' : ''}`);

    if (!response.ok) {
      console.error(`Firecrawl API responded with ${response.status}: ${responseText}`);
      
      // If Firecrawl API returns 404, the crawl might have expired or doesn't exist
      if (response.status === 404) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            status: 'expired',
            error: 'Crawl not found or has expired'
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 404 }
        );
      }
      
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
    
    console.log("Firecrawl status check response processed successfully");
    
    // Ensure the response has the expected format
    const statusResponse = {
      success: true,
      status: data.status || 'unknown',
      completed: data.completed || 0,
      total: data.total || 0,
      creditsUsed: data.creditsUsed || 0,
      expiresAt: data.expiresAt || null,
      data: data.data || []
    };
    
    return new Response(
      JSON.stringify(statusResponse),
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