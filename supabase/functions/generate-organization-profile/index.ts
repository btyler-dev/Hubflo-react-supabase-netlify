import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';
import { fetchBrandData, extractOrganizationData } from './lib/branddev.ts';
import { updateOrganizationWithBrandData, getOrganization } from './lib/organization-processor.ts';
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
    const { organizationId } = await req.json();
    
    if (!organizationId) {
      return new Response(
        JSON.stringify({ error: 'Missing organizationId parameter' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Processing brand data generation for organization: ${organizationId}`);

    // Get organization to validate it exists and get the website
    const orgResult = await getOrganization(organizationId);
    if (!orgResult.success) {
      return new Response(
        JSON.stringify({ error: orgResult.error }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const website = orgResult.data?.website;
    if (!website) {
      // Set ERROR status for missing website
      await setErrorStatus(organizationId, "No website URL found for organization");
      return new Response(
        JSON.stringify({ error: 'No website URL found for organization' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Fetching brand data for website: ${website}`);

    // Fetch brand data from Brand.dev
    let brandFetchResult
    try {
      brandFetchResult = await fetchBrandData(website)
      if (!brandFetchResult.success) {
        console.error('Brand Fetch failed:', brandFetchResult.error)
        await setErrorStatus(organizationId, brandFetchResult.error)
        return new Response(
          JSON.stringify({ 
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
      console.error('Brand Fetch failed:', error.message)
      await setErrorStatus(organizationId, error.message)
      return new Response(
        JSON.stringify({ 
          error: 'Failed to fetch brand data', 
          details: error.message 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Extract organization data from brand response
    const extractedData = extractOrganizationData(brandFetchResult.data)

    // Update organization with the extracted brand data
    const updateResult = await updateOrganizationWithBrandData(organizationId, extractedData)
    
    if (!updateResult.success) {
      return new Response(
        JSON.stringify({ error: updateResult.error }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Organization updated successfully');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Organization profile generated successfully',
        extractedData: extractedData
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in generate-organization-profile function:', error);
    
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        details: error.message
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

// Helper function to set ERROR status
async function setErrorStatus(organizationId: string, errorMessage: string) {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error("Missing Supabase environment variables for error status update");
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
    
    const { error } = await supabase
      .from('organizations')
      .update({ ai_information_fetch_status: "ERROR" })
      .eq('id', organizationId);

    if (error) {
      console.error("Error updating fetch status to ERROR:", error);
    } else {
      console.log(`AI information fetch status updated to ERROR: ${errorMessage}`);
    }
  } catch (error) {
    console.error("Error in setErrorStatus:", error);
  }
}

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
