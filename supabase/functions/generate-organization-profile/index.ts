import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { fetchBrandData, extractOrganizationData } from "./lib/branddev.ts";
import { updateOrganizationWithBrandData, getOrganization } from "./lib/organization-processor.ts";
// import openaiExtraction from "./lib/openai-extraction.ts"; // Commented out for now

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  organizationId?: string;
  websiteUrl?: string;
  // organizationName?: string; // For future OpenAI integration
  // websiteContent?: string;   // For future OpenAI integration
}

interface OrganizationProfileResponse {
  success: boolean;
  updated_fields?: string[];
  brand_data?: any;
  error?: string;
  details?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    console.log("Received request to generate-organization-profile with Brand Fetch");
    
    // Parse request body
    const requestText = await req.text();
    console.log(`Request body raw text (first 500 chars): ${requestText.substring(0, 500)}`);
    
    let body: RequestBody;
    try {
      body = JSON.parse(requestText);
    } catch (e) {
      console.error("Failed to parse request body:", e);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Invalid JSON in request body", 
          details: e.message 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }
    
    const { organizationId, websiteUrl } = body;
    
    console.log("Received request with:", {
      organizationId,
      websiteUrl,
    });

    // Validate required inputs
    if (!organizationId) {
      console.error("Missing organizationId");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "organizationId is required" 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    if (!websiteUrl) {
      console.error("Missing websiteUrl");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "websiteUrl is required for Brand Fetch" 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Step 1: Validate organization exists
    console.log("Step 1: Validating organization exists");
    const orgResult = await getOrganization(organizationId);
    if (!orgResult.success) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: orgResult.error || "Failed to fetch organization" 
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    console.log(`Organization found: ${orgResult.data?.name}`);

    // Step 2: Fetch brand data from Brand Fetch API
    console.log("Step 2: Fetching brand data from Brand Fetch API");
    const brandFetchResult = await fetchBrandData(websiteUrl);
    
    if (!brandFetchResult.success) {
      console.error(`Brand Fetch failed: ${brandFetchResult.error}`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Brand Fetch failed: ${brandFetchResult.error}` 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    if (!brandFetchResult.data) {
      console.error("No brand data returned from Brand Fetch");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "No brand data returned from Brand Fetch API" 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    console.log(`Brand data fetched successfully for: ${brandFetchResult.data.brand?.title || 'Unknown'}`);

    // Step 3: Extract relevant organization data from brand response
    console.log("Step 3: Extracting organization data from brand response");
    const extractedData = extractOrganizationData(brandFetchResult.data);

    if (Object.keys(extractedData).length === 0) {
      console.warn("No relevant data could be extracted from Brand Fetch response");
      return new Response(
        JSON.stringify({ 
          success: true, 
          updated_fields: [],
          brand_data: brandFetchResult.data,
          error: "No relevant organization data found in Brand Fetch response" 
        }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Step 4: Update organization with extracted brand data
    console.log("Step 4: Updating organization with extracted brand data");
    const updateResult = await updateOrganizationWithBrandData(organizationId, extractedData);

    if (!updateResult.success) {
      console.error(`Failed to update organization: ${updateResult.error}`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Failed to update organization: ${updateResult.error}` 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    console.log(`Successfully updated organization with ${updateResult.updated_fields?.length || 0} fields`);

    // Step 5: Return success response
    const response: OrganizationProfileResponse = {
      success: true,
      updated_fields: updateResult.updated_fields,
      brand_data: {
        name: brandFetchResult.data.brand?.title,
        domain: brandFetchResult.data.brand?.domain,
        extracted: extractedData
      }
    };

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Unexpected error in generate-organization-profile:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: "An unexpected error occurred",
        details: error instanceof Error ? error.message : String(error)
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});

/* 
COMMENTED OUT - ORIGINAL OPENAI INTEGRATION CODE
This code has been moved to lib/openai-extraction.ts and will be re-enabled later

The original code included:
- Website crawling with Firecrawl
- OpenAI API integration for content generation
- AI-powered profile generation
- Knowledge snippets creation

For now, we're focusing on Brand Fetch integration to get factual brand data
(logos, colors, employee count, location) which is more reliable than AI generation.
*/
