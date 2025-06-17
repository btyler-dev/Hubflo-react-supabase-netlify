import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

// Store the last function call globally (will be reset on function restart)
let lastAgentCall: {
  timestamp: string;
  functionCall: any;
  rawResponse: any;
} | null = null;

// Function to store the agent call
export function storeAgentCall(functionCall: any, rawResponse: any) {
  lastAgentCall = {
    timestamp: new Date().toISOString(),
    functionCall,
    rawResponse,
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!lastAgentCall) {
      return new Response(
        JSON.stringify({
          success: true,
          data: { message: "No agent calls have been made yet" },
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: lastAgentCall,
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
      fileName: "get-last-agent-call/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
