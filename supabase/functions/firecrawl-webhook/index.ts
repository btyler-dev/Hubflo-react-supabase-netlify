import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { corsHeaders } from "../_shared/cors.ts";

interface WebhookPayload {
  success: boolean;
  data?: {
    markdown?: string;
    metadata?: {
      title?: string;
      description?: string;
      sourceURL?: string;
      statusCode?: number;
      error?: string;
    };
  };
  error?: string;
  metadata?: {
    linkId: string;
    organizationId: string;
    agentId?: string;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    console.log("[firecrawl-webhook] Received webhook request");
    
    // Parse webhook payload
    let payload: WebhookPayload;
    try {
      payload = await req.json() as WebhookPayload;
      console.log("[firecrawl-webhook] Webhook payload:", JSON.stringify(payload, null, 2));
    } catch (e) {
      console.error("[firecrawl-webhook] Failed to parse webhook payload:", e);
      return new Response(
        JSON.stringify({ success: false, error: "Invalid webhook payload" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    // Validate required metadata
    if (!payload.metadata?.linkId) {
      console.error("[firecrawl-webhook] Missing linkId in webhook metadata");
      return new Response(
        JSON.stringify({ success: false, error: "Missing linkId in metadata" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const { linkId } = payload.metadata;

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("[firecrawl-webhook] Missing Supabase environment variables");
      return new Response(
        JSON.stringify({ success: false, error: "Server configuration error" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (payload.success && payload.data?.markdown) {
      // Successful crawl - update with content
      console.log(`[firecrawl-webhook] Processing successful crawl for link ${linkId}`);
      console.log(`[firecrawl-webhook] Content length: ${payload.data.markdown.length}`);
      
      const { error: updateError } = await supabase
        .from("knowledge_items")
        .update({
          content: payload.data.markdown,
          status: "completed",
          updated_at: new Date().toISOString()
        })
        .eq("id", linkId);

      if (updateError) {
        console.error(`[firecrawl-webhook] Failed to update knowledge item ${linkId}:`, updateError);
        return new Response(
          JSON.stringify({ success: false, error: "Database update failed" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      console.log(`[firecrawl-webhook] Successfully updated knowledge item ${linkId} with crawled content`);
      
    } else {
      // Failed crawl - update with error status
      const errorMessage = payload.error || payload.data?.metadata?.error || "Crawl failed";
      console.log(`[firecrawl-webhook] Processing failed crawl for link ${linkId}: ${errorMessage}`);
      
      const { error: updateError } = await supabase
        .from("knowledge_items")
        .update({
          status: "failed",
          updated_at: new Date().toISOString()
        })
        .eq("id", linkId);

      if (updateError) {
        console.error(`[firecrawl-webhook] Failed to update knowledge item ${linkId}:`, updateError);
        return new Response(
          JSON.stringify({ success: false, error: "Database update failed" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      console.log(`[firecrawl-webhook] Successfully updated knowledge item ${linkId} with failed status`);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Webhook processed successfully" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[firecrawl-webhook] Unexpected error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "An unexpected error occurred" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
}); 