import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.23.0";

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Content-Type": "application/json"
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Missing required environment variables for Supabase");
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders
    });
  }

  try {
    // Extract API key from multiple possible sources
    const url = new URL(req.url);
    const authHeader = req.headers.get("authorization");
    
    let apiKey = null;
    
    // Try Authorization header first (Bearer token)
    if (authHeader && authHeader.startsWith("Bearer ")) {
      apiKey = authHeader.replace("Bearer ", "");
    }
    // Fallback to URL parameter (for Zapier compatibility)
    else if (url.searchParams.get("api_key")) {
      apiKey = url.searchParams.get("api_key");
    }
    // Try direct Authorization header without Bearer
    else if (authHeader) {
      apiKey = authHeader;
    }

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          authenticated: false,
          error: "No API key provided. Include it in Authorization header or api_key parameter."
        }),
        {
          status: 401,
          headers: corsHeaders,
        }
      );
    }

    // Create Supabase client with service role key (bypasses RLS and JWT validation)
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Validate the API key using our custom function
    const { data: orgId, error: validationError } = await supabase
      .rpc('validate_api_key', { api_key: apiKey });

    if (validationError || !orgId) {
      console.error("API key validation failed:", validationError);
      return new Response(
        JSON.stringify({
          authenticated: false,
          error: "Invalid API key"
        }),
        {
          status: 401,
          headers: corsHeaders,
        }
      );
    }

    // Return success for authentication test
    return new Response(
      JSON.stringify({
        authenticated: true,
        message: "API key is valid",
        service: "FirmAgent Zapier Integration",
        organization_id: orgId,
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: corsHeaders,
      }
    );

  } catch (error) {
    console.error("Auth test error:", error);
    
    return new Response(
      JSON.stringify({
        authenticated: false,
        error: "Internal server error",
      }),
      {
        status: 500,
        headers: corsHeaders,
      }
    );
  }
}); 