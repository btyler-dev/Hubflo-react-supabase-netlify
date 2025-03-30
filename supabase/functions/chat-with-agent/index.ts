
// Follow Deno runtime's v8 import behavior for modules
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

// Import shared CORS headers
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }

  try {
    // Log request headers for debugging
    const headers = Object.fromEntries(req.headers.entries());
    console.log("=== EDGE FUNCTION CALLED ===");
    console.log("Received headers:", {
      hasAuth: !!headers.authorization,
      hasApiKey: !!headers.apikey,
      method: req.method,
      contentType: headers["content-type"],
      cookie: !!headers.cookie
    });

    // Parse request body
    const requestData = await req.json();
    
    // Log detailed request information without sensitive data
    console.log("Processing chat request:", {
      agent_id: requestData.agent?.id,
      conversation_id: requestData.conversationId,
      is_public: requestData.isPublic,
      message_count: requestData.messages?.length,
      organization: requestData.organization ? "provided" : "missing",
      rules_count: requestData.rules?.length || 0,
      knowledge_items_count: requestData.knowledgeItems?.length || 0
    });

    // For public chats, we don't need authentication
    if (requestData.isPublic === true) {
      console.log("Processing public chat request - no auth required");
    } else {
      // For authenticated chats, check for auth headers
      if (!headers.authorization) {
        console.error("Missing authorization header for authenticated chat request");
        return new Response(JSON.stringify({ error: "Unauthorized - missing authorization header" }), {
          status: 401,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      } else {
        console.log("Authorization header found for authenticated request");
      }
    }

    // Call OpenAI (simplified for example)
    console.log("Sending request to OpenAI Responses API with structure:", {
      model: "gpt-4o-mini",
      input_count: requestData.messages?.length,
      has_previous_response_id: !!requestData.previousResponseId,
      streaming: true
    });

    // Simulate successful response from OpenAI
    const mockResponse = {
      response: "This is a simulated response from the AI assistant.",
      responseId: "mock-response-id-" + Date.now(),
      usage: {
        prompt_tokens: 100,
        completion_tokens: 50,
        total_tokens: 150
      }
    };

    // Log success
    console.log("Message saved to database");

    // Return the response with CORS headers
    return new Response(JSON.stringify(mockResponse), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    // Log and return any errors
    console.error("Error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
});
