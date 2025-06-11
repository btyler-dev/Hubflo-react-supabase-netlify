import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { fetchBrandData, extractOrganizationData } from './lib/branddev.ts';
import { updateOrganizationWithBrandData, getOrganization } from './lib/organization-processor.ts';
import { createSupabaseClient } from './lib/supabase-client.ts';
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

// Helper function to set ERROR status
async function setErrorStatus(organizationId: string, errorMessage: string) {
  try {
    const supabase = createSupabaseClient();
    await supabase
      .from('organizations')
      .update({ ai_information_fetch_status: "ERROR" })
      .eq('id', organizationId);
    console.log(`Set ERROR status for organization ${organizationId}: ${errorMessage}`);
  } catch (error) {
    console.error('Failed to set error status:', error);
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  let requestBody: RequestBody | null = null;
  
  try {
    console.log("Received request to generate-organization-profile with Brand Fetch");
    
    // Parse request body once and store it
    requestBody = await req.json();
    const rawOrganizationId = requestBody?.organizationId;
    
    if (!rawOrganizationId || typeof rawOrganizationId !== 'string') {
      return new Response(
        JSON.stringify({ success: false, error: 'Organization ID is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Now we know organizationId is a string
    const organizationId: string = rawOrganizationId;
    console.log(`Processing brand data generation for organization: ${organizationId}`);

    // Get organization to validate it exists and get the website
    const orgResult = await getOrganization(organizationId);
    if (!orgResult.success) {
      console.error('Organization fetch failed:', orgResult.error);
      await setErrorStatus(organizationId, orgResult.error);
      return new Response(
        JSON.stringify({ success: false, error: orgResult.error }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const organization = orgResult.data;
    const website = organization.website;
    
    if (!website) {
      const errorMsg = 'No website URL found for organization';
      console.error(errorMsg);
      await setErrorStatus(organizationId, errorMsg);
      return new Response(
        JSON.stringify({ success: false, error: errorMsg }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Processing organization: ${organization.name} (${organizationId})`);
    console.log(`Website: ${website}`);

    // Fetch brand data from Brand.dev
    let brandFetchResult;
    try {
      brandFetchResult = await fetchBrandData(website)
      if (!brandFetchResult.success) {
        console.error('Brand Fetch failed:', brandFetchResult.error)
        await setErrorStatus(organizationId, brandFetchResult.error)
        return new Response(
          JSON.stringify({ 
            success: false,
            error: 'Failed to fetch brand data', 
            details: brandFetchResult.error 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
      console.log('Brand data fetched successfully')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Brand Fetch failed:', errorMessage)
      await setErrorStatus(organizationId, errorMessage)
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Failed to fetch brand data', 
          details: errorMessage 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Check if brand data was returned
    if (!brandFetchResult.data) {
      const errorMsg = 'Brand Fetch returned no data';
      console.error(errorMsg);
      await setErrorStatus(organizationId, errorMsg);
      return new Response(
        JSON.stringify({ success: false, error: 'No brand data returned' }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    // Extract organization data from brand response - wrap in try-catch to handle malformed data
    let extractedData;
    try {
      extractedData = extractOrganizationData(brandFetchResult.data);
      console.log('Extracted brand data:', extractedData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Failed to parse brand data:', errorMessage);
      await setErrorStatus(organizationId, errorMessage);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Failed to parse brand data', 
          details: errorMessage 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Update organization with the extracted brand data
    const updateResult = await updateOrganizationWithBrandData(organizationId, extractedData)
    
    if (!updateResult.success) {
      console.error('Organization update failed:', updateResult.error)
      await setErrorStatus(organizationId, updateResult.error)
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Failed to update organization', 
          details: updateResult.error 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('Organization profile updated successfully');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Organization profile updated successfully',
        updated_fields: updateResult.updated_fields,
        brand_data: updateResult.data
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Unexpected error:', error);
    
    // Try to extract organizationId from stored request body for error tracking
    if (requestBody?.organizationId && typeof requestBody.organizationId === 'string') {
      await setErrorStatus(requestBody.organizationId, errorMessage || 'Unknown error');
    }
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Internal server error', 
        details: errorMessage 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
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
