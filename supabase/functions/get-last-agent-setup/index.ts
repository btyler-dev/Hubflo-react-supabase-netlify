import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the last function call data from environment variables
    const lastFunctionCall = Deno.env.get("LAST_FUNCTION_CALL");
    const lastFunctionCallTime = Deno.env.get("LAST_FUNCTION_CALL_TIME");

    if (!lastFunctionCall) {
      return new Response(
        JSON.stringify({
          success: true,
          data: { message: "No agent calls have been recorded yet" },
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // Parse the function call data
    let parsedCall;
    try {
      parsedCall = JSON.parse(lastFunctionCall);
    } catch (parseError) {
      // If it's not valid JSON, just return it as a string
      parsedCall = lastFunctionCall;
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          timestamp: lastFunctionCallTime || new Date().toISOString(),
          functionCall: parsedCall,
        },
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    return errorResponse({
      fileName: "get-last-agent-setup/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
