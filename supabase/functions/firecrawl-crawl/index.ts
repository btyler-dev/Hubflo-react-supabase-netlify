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
      body = (await req.json()) as RequestBody;
      // Only log non-sensitive fields
      console.log(
        "Request body:",
        JSON.stringify({
          url: body.url,
          limit: body.limit,
          linkId: body.linkId,
          organizationId: body.organizationId,
          agentId: body.agentId,
        }),
      );
    } catch (e) {
      console.error("Failed to parse request body:", e);
      return new Response(
        JSON.stringify({ success: false, error: "Invalid request body" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    // Use the provided limit or default to 10
    const {
      url,
      limit = 10,
      scrapeOptions,
      linkId,
      organizationId,
      agentId,
    } = body;

    if (!url) {
      console.error("URL is missing in request");
      return new Response(
        JSON.stringify({ success: false, error: "URL is required" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    if (!linkId || !organizationId) {
      console.error("linkId or organizationId is missing in request");
      return new Response(
        JSON.stringify({
          success: false,
          error: "linkId and organizationId are required",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const apiKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!apiKey) {
      console.error("Firecrawl API key not configured");
      return new Response(
        JSON.stringify({
          success: false,
          error: "Firecrawl API key not configured",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 500,
        },
      );
    }

    // Get Supabase URL for webhook
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl) {
      console.error("Supabase URL not configured");
      return new Response(
        JSON.stringify({
          success: false,
          error: "Supabase URL not configured",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 500,
        },
      );
    }

    // --- Webhook URL test ---
    const webhookUrl = `${supabaseUrl}/functions/v1/firecrawl-webhook`;
    try {
      const webhookTest = await fetch(webhookUrl, { method: "OPTIONS" });
      if (webhookTest.status < 200 || webhookTest.status >= 300) {
        console.error(
          "Webhook endpoint did not return 2xx:",
          webhookTest.status,
        );
        return new Response(
          JSON.stringify({
            success: false,
            error: "Webhook endpoint is not available. Please contact support.",
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 500,
          },
        );
      }
    } catch (e) {
      console.error("Failed to reach webhook endpoint:", e);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Could not reach webhook endpoint. Please contact support.",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 500,
        },
      );
    }

    console.log(
      `Making crawl request to Firecrawl API for URL: ${url} with limit: ${limit}`,
    );

    const firecrawlPayload = {
      url,
      limit,
      scrapeOptions: scrapeOptions || {
        formats: ["markdown"],
      },
      webhook: {
        url: webhookUrl,
        events: ["completed", "failed"],
        headers: {
          // Do not log this value
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          "Content-Type": "application/json",
        },
        metadata: {
          linkId,
          organizationId,
          ...(agentId && { agentId }),
        },
      },
    };

    // Only log non-sensitive payload fields
    console.log(
      "Payload being sent to Firecrawl API:",
      JSON.stringify(
        {
          url,
          limit,
          webhook: {
            url: webhookUrl,
            events: ["completed", "failed"],
            metadata: { linkId, organizationId, agentId },
          },
        },
        null,
        2,
      ),
    );

    // --- Timeout and retry logic ---
    async function fetchWithTimeoutAndRetry(
      url,
      options,
      timeoutMs = 30000,
      retries = 2,
    ) {
      for (let attempt = 0; attempt <= retries; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const response = await fetch(url, {
            ...options,
            signal: controller.signal,
          });
          clearTimeout(timeout);
          if (
            response.status === 429 ||
            (response.status >= 500 && response.status < 600)
          ) {
            if (attempt < retries) {
              console.warn(
                `Transient error (${response.status}), retrying... [${attempt + 1}/${retries}]`,
              );
              await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
              continue;
            }
          }
          return response;
        } catch (e) {
          clearTimeout(timeout);
          if (e.name === "AbortError") {
            if (attempt < retries) {
              console.warn(`Timeout, retrying... [${attempt + 1}/${retries}]`);
              continue;
            }
            return {
              ok: false,
              status: 504,
              text: async () => "Request timed out",
            };
          }
          if (attempt < retries) {
            console.warn(
              `Fetch error, retrying... [${attempt + 1}/${retries}]`,
              e,
            );
            await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
            continue;
          }
          throw e;
        }
      }
      // Should not reach here
      return { ok: false, status: 500, text: async () => "Unknown error" };
    }

    const response = await fetchWithTimeoutAndRetry(FIRECRAWL_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(firecrawlPayload),
    });

    const responseText = await response.text();
    console.log(`Firecrawl API response status: ${response.status}`);
    // Do not log full response body in production, just status and a short preview
    console.log(
      `Firecrawl API response body: ${responseText.substring(0, 200)}${responseText.length > 200 ? "..." : ""}`,
    );

    if (!response.ok) {
      console.error(
        `Firecrawl API responded with ${response.status}: ${responseText.substring(0, 200)}`,
      );
      let userError = "Unknown error occurred.";
      if (response.status === 429)
        userError =
          "The website crawl service is rate limited. Please try again later.";
      else if (response.status === 504)
        userError =
          "The website crawl service timed out. Please try again later.";
      else if (response.status >= 500)
        userError =
          "The website crawl service is currently unavailable. Please try again later.";
      else if (response.status === 400)
        userError =
          "Invalid request to the website crawl service. Please check your input.";
      return new Response(
        JSON.stringify({
          success: false,
          error: userError,
          details: responseText.substring(0, 500),
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: response.status,
        },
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
          error: "Failed to parse website crawl service response.",
          rawResponse: responseText.substring(0, 1000),
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 500,
        },
      );
    }

    console.log("Firecrawl API response processed successfully");

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Unexpected error in firecrawl-crawl:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "An unexpected error occurred",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    );
  }
});
