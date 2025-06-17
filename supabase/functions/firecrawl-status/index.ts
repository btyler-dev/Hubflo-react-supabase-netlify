import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

const FIRECRAWL_API_URL = "https://api.firecrawl.dev/v1/crawl";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/");
    const crawlId = pathParts[pathParts.length - 1];

    console.log(`Received request to check status for crawl ID: ${crawlId}`);

    if (!crawlId) {
      return errorResponse({
        fileName: "firecrawl-status/index.ts",
        functionName: "handler",
        status: 400,
        details: "Crawl ID is required",
      });
    }

    const apiKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!apiKey) {
      console.error("Firecrawl API key not configured");
      return errorResponse({
        fileName: "firecrawl-status/index.ts",
        functionName: "handler",
        status: 500,
        details: "Firecrawl API key not configured",
      });
    }

    console.log(`Checking status with Firecrawl API for crawl ID: ${crawlId}`);

    // Call Firecrawl API to get crawl status
    const response = await fetch(`${FIRECRAWL_API_URL}/${crawlId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
    });

    const responseText = await response.text();
    console.log(`Firecrawl API response status: ${response.status}`);
    console.log(
      `Firecrawl API response body: ${responseText.substring(0, 500)}${responseText.length > 500 ? "..." : ""}`,
    );

    if (!response.ok) {
      console.error(
        `Firecrawl API responded with ${response.status}: ${responseText}`,
      );

      // If Firecrawl API returns 404, the crawl might have expired or doesn't exist
      if (response.status === 404) {
        return errorResponse({
          fileName: "firecrawl-status/index.ts",
          functionName: "handler",
          status: 404,
          details: "Crawl not found or has expired",
        });
      }

      return errorResponse({
        fileName: "firecrawl-status/index.ts",
        functionName: "handler",
        status: response.status,
        details: `Firecrawl API error: ${response.status} ${response.statusText}`,
      });
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse Firecrawl API response:", e);
      return errorResponse({
        fileName: "firecrawl-status/index.ts",
        functionName: "handler",
        status: 500,
        details: "Failed to parse Firecrawl API response",
      });
    }

    console.log("Firecrawl status check response processed successfully");

    // Ensure the response has the expected format
    const statusResponse = {
      success: true,
      status: data.status || "unknown",
      completed: data.completed || 0,
      total: data.total || 0,
      creditsUsed: data.creditsUsed || 0,
      expiresAt: data.expiresAt || null,
      data: data.data || [],
    };

    return new Response(JSON.stringify(statusResponse), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Unexpected error in firecrawl-status:", error);
    return errorResponse({
      fileName: "firecrawl-status/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
