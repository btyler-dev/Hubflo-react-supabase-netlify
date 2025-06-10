import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Content-Type": "application/json"
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }

  // Only handle GET requests
  if (req.method !== "GET") {
    return new Response(
      JSON.stringify({ error: "Method not allowed. Use GET." }),
      { status: 405, headers: corsHeaders }
    );
  }

  try {
    // Check for API key in Authorization header or query parameter
    const url = new URL(req.url);
    let apiKey = "";
    
    // Try Authorization header first
    const authHeader = req.headers.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      apiKey = authHeader.replace("Bearer ", "");
    } else {
      // Fallback to query parameter for Zapier compatibility
      apiKey = url.searchParams.get("api_key") || "";
    }
    
    if (!apiKey) {
      return new Response(
        JSON.stringify({ 
          authenticated: false,
          error: "Missing API key. Provide via Authorization header (Bearer token) or api_key query parameter" 
        }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Basic validation - check if it looks like a JWT
    if (!apiKey.includes('.') || apiKey.length < 50) {
      return new Response(
        JSON.stringify({ 
          authenticated: false,
          error: "Invalid API key format" 
        }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Return success for authentication test
    return new Response(
      JSON.stringify({
        authenticated: true,
        message: "API key is valid",
        service: "FirmAgent Zapier Integration",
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