
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.23.0";
import { corsHeaders } from "../_shared/cors.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Try to parse the request body as JSON
    let publicId;
    const url = new URL(req.url);
    
    console.log("Edge Function get-public-agent: Request URL:", req.url);
    console.log("Edge Function get-public-agent: Path:", url.pathname);
    console.log("Edge Function get-public-agent: Search params:", url.searchParams.toString());
    
    try {
      // First try to get publicId from request body
      const requestData = await req.json();
      publicId = requestData.publicId;
      console.log("Edge Function get-public-agent: Found publicId in request body:", publicId);
    } catch (e) {
      // If parsing fails or no body, check URL path and query params
      
      // Check query params first
      publicId = url.searchParams.get("publicId");
      
      if (publicId) {
        console.log("Edge Function get-public-agent: Found publicId in query params:", publicId);
      } else {
        // If not in query params, try path
        const paths = url.pathname.split("/");
        // Try to find publicId in path - it's likely the last segment
        const potentialId = paths[paths.length - 1];
        
        // Simple validation to ensure it looks like a UUID
        if (potentialId && potentialId.length > 8 && potentialId.includes("-")) {
          publicId = potentialId;
          console.log("Edge Function get-public-agent: Found potential publicId in path:", publicId);
        }
      }
    }

    console.log("Edge Function get-public-agent: Final publicId to use:", publicId);

    if (!publicId) {
      return new Response(
        JSON.stringify({ error: "No agent ID provided" }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400 
        }
      );
    }

    // Create a Supabase client
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // First, try to directly find the agent with the exact public_id
    console.log(`First attempt: Querying agents table for public_id=${publicId} and is_active=true`);

    // Fetch agent data
    let { data: agentData, error: agentError } = await supabase
      .from("agents")
      .select("*, organization_id")
      .eq("public_id", publicId)
      .eq("is_active", true)
      .maybeSingle();

    // If not found, try checking if this is actually a template ID that was copied
    if (!agentData && !agentError) {
      console.log("Agent not found directly. Checking if this is a template ID that was copied.");
      const { data: templateAgents, error: templateError } = await supabase
        .from("agents") 
        .select("*")
        .eq("is_template", true)
        .eq("public_id", publicId)
        .maybeSingle();
      
      if (templateAgents) {
        console.log("Found matching template agent. Now looking for non-template copies.");
        // If we found a template with this public_id, look for non-template agents created from it
        const { data: derivedAgents, error: derivedError } = await supabase
          .from("agents")
          .select("*, organization_id")
          .eq("is_active", true)
          .eq("is_template", false)
          .eq("public_id", publicId);
          
        if (derivedAgents && derivedAgents.length > 0) {
          console.log(`Found ${derivedAgents.length} active derived agents.`);
          // Use the first active non-template agent found
          agentData = derivedAgents[0];
        } else {
          console.log("No active derived agents found.");
        }
      }
    }

    if (agentError) {
      console.error("Error fetching agent:", agentError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch agent details", details: agentError }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 500 
        }
      );
    }

    if (!agentData) {
      console.error("No agent found with public_id:", publicId);
      return new Response(
        JSON.stringify({ error: "Agent not found or inactive", publicId }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 404 
        }
      );
    }

    console.log("Found agent:", agentData.title);

    let organizationData = null;

    // Fetch organization data if available
    if (agentData.organization_id) {
      try {
        console.log("Fetching organization with ID:", agentData.organization_id);
        const { data: orgData, error: orgError } = await supabase
          .rpc('get_organization_by_id', { org_id: agentData.organization_id });

        if (orgError) {
          console.error("Error fetching organization:", orgError);
          // Continue without organization data
        } else if (orgData && orgData.length > 0) {
          console.log("Found organization:", orgData[0].name);
          organizationData = orgData[0];
        } else {
          console.warn("Organization not found for id:", agentData.organization_id);
        }
      } catch (orgErr) {
        console.error("Exception fetching organization:", orgErr);
      }
    }

    // Return the data with CORS headers
    return new Response(
      JSON.stringify({
        agent: agentData,
        organization: organizationData
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );
  } catch (error) {
    console.error("Unhandled error in get-public-agent:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: String(error) }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});
