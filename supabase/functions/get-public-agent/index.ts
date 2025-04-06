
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
    // Extract the agentId from the URL
    const url = new URL(req.url);
    const paths = url.pathname.split("/");
    const publicId = paths[paths.length - 1];

    console.log("Edge Function get-public-agent: Received request for agent with publicId:", publicId);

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

    // Fetch agent data - Debug query parameters
    console.log(`Querying agents table for public_id=${publicId} and is_active=true`);

    // Fetch agent data
    const { data: agentData, error: agentError } = await supabase
      .from("agents")
      .select("*, organization_id")
      .eq("public_id", publicId)
      .eq("is_active", true)
      .maybeSingle();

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

    // Return the data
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
