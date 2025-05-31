import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { corsHeaders } from "../_shared/cors.ts";

interface WebhookPayload {
  success: boolean;
  id?: string;
  type?: string;
  event?: string;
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

    const { linkId, organizationId, agentId } = payload.metadata;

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

    // Check for success event using either 'type' or 'event' property
    const isCompletedEvent = payload.type === "crawl.completed" || payload.event === "completed";

    if (isCompletedEvent) {
      console.log(`Crawl completed for link ${linkId}, fetching actual data from Firecrawl...`);
      
      // Extract crawl ID from payload
      const crawlId = payload.id;
      if (!crawlId) {
        console.error(`No crawl ID in completed webhook for link ${linkId}`);
        return new Response(
          JSON.stringify({ success: false, error: "Missing crawl ID" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Fetch actual crawl data from Firecrawl
      try {
        const firecrawlApiKey = Deno.env.get("FIRECRAWL_API_KEY");
        if (!firecrawlApiKey) {
          throw new Error("Missing Firecrawl API key");
        }

        console.log(`Fetching crawl data for crawl ID: ${crawlId}`);
        const crawlStatusResponse = await fetch(`https://api.firecrawl.dev/v1/crawl/${crawlId}`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${firecrawlApiKey}`,
            "Content-Type": "application/json"
          }
        });

        if (!crawlStatusResponse.ok) {
          throw new Error(`Failed to fetch crawl data: ${crawlStatusResponse.status}`);
        }

        const crawlData = await crawlStatusResponse.json();
        console.log(`Fetched crawl data for ${linkId}. Data length: ${crawlData.data ? crawlData.data.length : 0}`);

        // Extract content from the actual crawl data
        let content = "";
        if (crawlData.data && Array.isArray(crawlData.data) && crawlData.data.length > 0 && crawlData.data[0].markdown) {
          content = crawlData.data[0].markdown;
          console.log(`Extracted content length: ${content.length} characters`);
        }

        if (!content) {
          console.log(`No content found in crawl data for link ${linkId}`);
          // Treat as failed crawl
          const { error: updateError } = await supabase
            .from("knowledge_items")
            .update({
              crawl_status: "failed",
              updated_at: new Date().toISOString()
            })
            .eq("id", linkId);

          if (updateError) {
            console.error(`Failed to update knowledge item ${linkId} with failed status:`, updateError);
          }

          return new Response(
            JSON.stringify({ 
              success: true, 
              message: "Crawl completed but no content extracted" 
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }

        // Update with actual content
        const { error: updateError } = await supabase
          .from("knowledge_items")
          .update({
            content: content,
            crawl_status: "completed",
            updated_at: new Date().toISOString()
          })
          .eq("id", linkId);

        if (updateError) {
          console.error("Failed to update knowledge item:", updateError);
          return new Response(
            JSON.stringify({ error: "Failed to update knowledge item" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
          );
        }

        console.log(`Content updated for link ${linkId}, triggering AI processing...`);

        // Trigger AI processing now that we have content
        try {
          const fileServiceUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/file-service`;
          const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

          const aiProcessResponse = await fetch(fileServiceUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${serviceKey}`
            },
            body: JSON.stringify({
              action: "processLinkForAI",
              linkId,
              organizationId,
              agentId
            })
          });

          if (!aiProcessResponse.ok) {
            const errorText = await aiProcessResponse.text();
            console.error(`AI processing failed for link ${linkId}:`, errorText);
            // Don't fail the webhook for this - content was already stored
          } else {
            console.log(`AI processing completed successfully for link ${linkId}`);
          }
        } catch (error) {
          console.error(`Error triggering AI processing for link ${linkId}:`, error);
          // Don't fail the webhook for this - content was already stored
        }

        return new Response(
          JSON.stringify({ success: true, message: "Content updated and AI processing triggered" }),
          { headers: { "Content-Type": "application/json" } }
        );
        
      } catch (fetchError) {
        console.error(`Failed to fetch crawl data for ${linkId}:`, fetchError);
        // Treat as failed
        const { error: updateError } = await supabase
          .from("knowledge_items")
          .update({
            crawl_status: "failed", 
            updated_at: new Date().toISOString()
          })
          .eq("id", linkId);
          
        if (updateError) {
          console.error(`Failed to update knowledge item ${linkId} with failed status:`, updateError);
        }
        
        return new Response(
          JSON.stringify({ success: true, message: "Failed to fetch crawl data", error: fetchError.message }),
          { headers: { "Content-Type": "application/json" } }
        );
      }
      
    } else if (payload.type === "crawl.failed" || payload.event === "failed" || !payload.success) {
      // Failed crawl
      const errorMessage = payload.error || payload.data?.metadata?.error || "Crawl failed";
      console.log(`Processing failed crawl for link ${linkId}: ${errorMessage}`);
      
      const { error: updateError } = await supabase
        .from("knowledge_items")
        .update({
          crawl_status: "failed",
          updated_at: new Date().toISOString()
        })
        .eq("id", linkId);

      if (updateError) {
        console.error(`Failed to update knowledge item ${linkId}:`, updateError);
        return new Response(
          JSON.stringify({ success: false, error: "Database update failed" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
        );
      }

      console.log(`Successfully updated knowledge item ${linkId} with failed status: ${errorMessage}`);
      
      return new Response(
        JSON.stringify({ success: true, message: "Failed crawl processed", reason: errorMessage }),
        { headers: { "Content-Type": "application/json" } }
      );
      
    } else {
      console.log(`Received unhandled webhook event for link ${linkId}:`, payload.type || payload.event);
      return new Response(
        JSON.stringify({ success: true, message: "Event received but not processed" }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

  } catch (error) {
    console.error("[firecrawl-webhook] Unexpected error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || "An unexpected error occurred" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
}); 