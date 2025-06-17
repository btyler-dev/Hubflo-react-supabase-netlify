import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

interface RequestBody {
  action: string;
  vectorStoreId?: string;
  fileId?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Missing Supabase configuration",
        status: 500,
      });
    }

    if (!OPENAI_API_KEY) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Missing OpenAI API key",
        status: 500,
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Missing authorization header",
        status: 401,
      });
    }

    // Get user from token
    let user, userError;
    try {
      const userRes = await supabase.auth.getUser(
        authHeader.replace("Bearer ", ""),
      );
      user = userRes.data.user;
      userError = userRes.error;
    } catch (err) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Failed to validate user token",
        status: 401,
        details: err?.message || err,
      });
    }

    if (userError || !user) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Invalid token",
        status: 401,
        details: userError?.message,
      });
    }

    // Check if user is super admin
    let profile, profileError;
    try {
      const profileRes = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", user.id)
        .single();
      profile = profileRes.data;
      profileError = profileRes.error;
    } catch (err) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Failed to fetch user profile",
        status: 500,
        details: err?.message || err,
      });
    }
    if (profileError || !profile?.organization_id) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Access denied - no organization",
        status: 403,
        details: profileError?.message,
      });
    }

    let organization, orgError;
    try {
      const orgRes = await supabase
        .from("organizations")
        .select("is_super_admin")
        .eq("id", profile.organization_id)
        .single();
      organization = orgRes.data;
      orgError = orgRes.error;
    } catch (err) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Failed to fetch organization",
        status: 500,
        details: err?.message || err,
      });
    }
    if (orgError || !organization?.is_super_admin) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Access denied - not super admin",
        status: 403,
        details: orgError?.message,
      });
    }

    let body: RequestBody;
    try {
      body = await req.json();
    } catch (err) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Invalid JSON body",
        status: 400,
        details: err?.message || err,
      });
    }
    const { action, vectorStoreId, fileId } = body;

    if (!action) {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Missing action in request body",
        status: 400,
      });
    }

    if (action === "list-files") {
      if (!vectorStoreId) {
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: "Vector store ID is required",
          status: 400,
        });
      }
      // Call OpenAI API to list vector store files
      let response;
      try {
        response = await fetch(
          `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
          {
            headers: {
              Authorization: `Bearer ${OPENAI_API_KEY}`,
              "Content-Type": "application/json",
              "OpenAI-Beta": "assistants=v2",
            },
          },
        );
      } catch (err) {
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: "Failed to call OpenAI API (list-files)",
          status: 502,
          details: err?.message || err,
        });
      }
      if (!response.ok) {
        const errorText = await response.text();
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: `OpenAI API error: ${response.status} ${response.statusText}`,
          status: response.status,
          details: errorText,
        });
      }
      let data;
      try {
        data = await response.json();
      } catch (err) {
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: "Failed to parse OpenAI response (list-files)",
          status: 502,
          details: err?.message || err,
        });
      }
      return new Response(JSON.stringify({ data }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else if (action === "get-file-content") {
      if (!vectorStoreId || !fileId) {
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: "Vector store ID and file ID are required",
          status: 400,
        });
      }
      // Call OpenAI API to get vector store file content
      let response;
      try {
        response = await fetch(
          `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files/${fileId}/content`,
          {
            headers: {
              Authorization: `Bearer ${OPENAI_API_KEY}`,
              "OpenAI-Beta": "assistants=v2",
            },
          },
        );
      } catch (err) {
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: "Failed to call OpenAI API (get-file-content)",
          status: 502,
          details: err?.message || err,
        });
      }
      if (!response.ok) {
        const errorText = await response.text();
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: `OpenAI API error: ${response.status} ${response.statusText}`,
          status: response.status,
          details: errorText,
        });
      }
      let data;
      try {
        data = await response.json();
      } catch (err) {
        return errorResponse({
          fileName: "admin-vector-store-debug/index.ts",
          functionName: "handler",
          message: "Failed to parse OpenAI response (get-file-content)",
          status: 502,
          details: err?.message || err,
        });
      }
      // Log the raw response for debugging
      console.log(
        "OpenAI file content response:",
        JSON.stringify(data, null, 2),
      );
      console.log("Content array length:", data?.content?.length || 0);
      return new Response(
        JSON.stringify({
          data,
          debug: {
            vectorStoreId,
            fileId,
            responseStatus: response.status,
            contentLength: data?.content?.length || 0,
            hasContent: !!data?.content,
            keys: Object.keys(data || {}),
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    } else {
      return errorResponse({
        fileName: "admin-vector-store-debug/index.ts",
        functionName: "handler",
        message: "Invalid action",
        status: 400,
      });
    }
  } catch (error) {
    return errorResponse({
      fileName: "admin-vector-store-debug/index.ts",
      functionName: "handler",
      message: "Internal server error",
      status: 500,
      details: error?.message || error,
    });
  }
});
