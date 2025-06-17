import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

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
      payload = (await req.json()) as WebhookPayload;
      console.log(
        "[firecrawl-webhook] Webhook payload:",
        JSON.stringify(payload, null, 2),
      );
    } catch (e) {
      console.error("[firecrawl-webhook] Failed to parse webhook payload:", e);
      return errorResponse({
        fileName: "firecrawl-webhook/index.ts",
        functionName: "handler",
        status: 400,
        details: "Invalid webhook payload",
      });
    }

    // Validate required metadata
    if (!payload.metadata?.linkId) {
      console.error("[firecrawl-webhook] Missing linkId in webhook metadata");
      return errorResponse({
        fileName: "firecrawl-webhook/index.ts",
        functionName: "handler",
        status: 400,
        details: "Missing linkId in metadata",
      });
    }

    const { linkId, organizationId, agentId } = payload.metadata;

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error(
        "[firecrawl-webhook] Missing Supabase environment variables",
      );
      return errorResponse({
        fileName: "firecrawl-webhook/index.ts",
        functionName: "handler",
        status: 500,
        details: "Server configuration error",
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check for success event using either 'type' or 'event' property
    const isCompletedEvent =
      payload.type === "crawl.completed" || payload.event === "completed";

    if (isCompletedEvent) {
      console.log(
        `Crawl completed for link ${linkId}, fetching actual data from Firecrawl...`,
      );

      // Extract crawl ID from payload
      const crawlId = payload.id;
      if (!crawlId) {
        console.error(`No crawl ID in completed webhook for link ${linkId}`);
        return errorResponse({
          fileName: "firecrawl-webhook/index.ts",
          functionName: "handler",
          status: 400,
          details: "Missing crawl ID",
        });
      }

      // Fetch actual crawl data from Firecrawl
      try {
        const firecrawlApiKey = Deno.env.get("FIRECRAWL_API_KEY");
        if (!firecrawlApiKey) {
          throw new Error("Missing Firecrawl API key");
        }

        console.log(`Fetching crawl data for crawl ID: ${crawlId}`);
        const crawlStatusResponse = await fetch(
          `https://api.firecrawl.dev/v1/crawl/${crawlId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${firecrawlApiKey}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!crawlStatusResponse.ok) {
          throw new Error(
            `Failed to fetch crawl data: ${crawlStatusResponse.status}`,
          );
        }

        const crawlData = await crawlStatusResponse.json();
        console.log(
          `Fetched crawl data for ${linkId}. Data length: ${crawlData.data ? crawlData.data.length : 0}`,
        );

        // Extract content from ALL pages in the crawl data
        if (
          crawlData.data &&
          Array.isArray(crawlData.data) &&
          crawlData.data.length > 0
        ) {
          console.log(
            `Processing ${crawlData.data.length} pages from crawl ${crawlId}`,
          );

          let finalContent = "";
          const validPages = [];

          // Filter pages with actual content
          for (let i = 0; i < crawlData.data.length; i++) {
            const pageData = crawlData.data[i];

            if (pageData.markdown && pageData.markdown.trim().length > 0) {
              validPages.push({
                content: pageData.markdown,
                title: pageData.metadata?.title || `Page ${i + 1}`,
                url: pageData.metadata?.sourceURL || "",
              });
            }
          }

          if (validPages.length === 0) {
            console.log(
              `No valid content found in any page for link ${linkId}`,
            );
            // Mark as failed crawl
            const { error: updateError } = await supabase
              .from("knowledge_items")
              .update({
                crawl_status: "failed",
                updated_at: new Date().toISOString(),
              })
              .eq("id", linkId);

            if (updateError) {
              console.error(
                `Failed to update knowledge item ${linkId} with failed status:`,
                updateError,
              );
            }

            return new Response(
              JSON.stringify({
                success: true,
                message: "Crawl completed but no content extracted",
              }),
              { headers: { "Content-Type": "application/json" } },
            );
          } else if (validPages.length === 1) {
            // Single page - store content directly without extra formatting
            finalContent = validPages[0].content;
            console.log(`Single page crawl: ${finalContent.length} characters`);
          } else {
            // Multiple pages - concatenate with separators and page info
            console.log(
              `Multi-page crawl: combining ${validPages.length} pages`,
            );

            for (let i = 0; i < validPages.length; i++) {
              const page = validPages[i];

              if (i > 0) {
                finalContent += "\n\n---\n\n";
              }

              // Add page header for multi-page content
              finalContent += `# ${page.title}\n\n`;
              if (page.url) {
                finalContent += `**Source URL:** ${page.url}\n\n`;
              }
              finalContent += page.content;
            }
          }

          // Update with final content
          const { error: updateError } = await supabase
            .from("knowledge_items")
            .update({
              content: finalContent,
              crawl_status: "completed",
              updated_at: new Date().toISOString(),
            })
            .eq("id", linkId);

          if (updateError) {
            console.error("Failed to update knowledge item:", updateError);
            return errorResponse({
              fileName: "firecrawl-webhook/index.ts",
              functionName: "handler",
              status: 500,
              details: "Failed to update knowledge item",
            });
          }

          console.log(
            `Content updated for link ${linkId}: ${finalContent.length} characters from ${validPages.length} page(s)`,
          );

          // Trigger AI processing now that we have content
          try {
            const fileServiceUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/file-service`;
            const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

            const aiProcessResponse = await fetch(fileServiceUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${serviceKey}`,
              },
              body: JSON.stringify({
                action: "processKnowledgeItem",
                knowledgeItemId: linkId,
                organizationId,
              }),
            });

            if (!aiProcessResponse.ok) {
              const errorText = await aiProcessResponse.text();
              console.error(
                `AI processing failed for link ${linkId}:`,
                errorText,
              );
              // Don't fail the webhook for this - content was already stored
            } else {
              console.log(
                `AI processing completed successfully for link ${linkId}`,
              );
            }
          } catch (error) {
            console.error(
              `Error triggering AI processing for link ${linkId}:`,
              error,
            );
            // Don't fail the webhook for this - content was already stored
          }

          return new Response(
            JSON.stringify({
              success: true,
              message: "Content updated and AI processing triggered",
            }),
            { headers: { "Content-Type": "application/json" } },
          );
        } else {
          console.log(`No pages found in crawl data for link ${linkId}`);
          // Mark as failed
          const { error: updateError } = await supabase
            .from("knowledge_items")
            .update({
              crawl_status: "failed",
              updated_at: new Date().toISOString(),
            })
            .eq("id", linkId);

          if (updateError) {
            console.error(
              `Failed to update knowledge item ${linkId} with failed status:`,
              updateError,
            );
          }

          return new Response(
            JSON.stringify({
              success: true,
              message: "Crawl completed but no pages found",
            }),
            { headers: { "Content-Type": "application/json" } },
          );
        }
      } catch (fetchError) {
        console.error(`Failed to fetch crawl data for ${linkId}:`, fetchError);
        // Treat as failed
        const { error: updateError } = await supabase
          .from("knowledge_items")
          .update({
            crawl_status: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", linkId);

        if (updateError) {
          console.error(
            `Failed to update knowledge item ${linkId} with failed status:`,
            updateError,
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: "Failed to fetch crawl data",
            error: fetchError.message,
          }),
          { headers: { "Content-Type": "application/json" } },
        );
      }
    } else if (
      payload.type === "crawl.failed" ||
      payload.event === "failed" ||
      !payload.success
    ) {
      // Failed crawl
      const errorMessage =
        payload.error || payload.data?.metadata?.error || "Crawl failed";
      console.log(
        `Processing failed crawl for link ${linkId}: ${errorMessage}`,
      );

      const { error: updateError } = await supabase
        .from("knowledge_items")
        .update({
          crawl_status: "failed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", linkId);

      if (updateError) {
        console.error(
          `Failed to update knowledge item ${linkId}:`,
          updateError,
        );
        return errorResponse({
          fileName: "firecrawl-webhook/index.ts",
          functionName: "handler",
          status: 500,
          details: "Database update failed",
        });
      }

      console.log(
        `Successfully updated knowledge item ${linkId} with failed status: ${errorMessage}`,
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: "Failed crawl processed",
          reason: errorMessage,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } else {
      console.log(
        `Received unhandled webhook event for link ${linkId}:`,
        payload.type || payload.event,
      );
      return new Response(
        JSON.stringify({
          success: true,
          message: "Event received but not processed",
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    }
  } catch (error) {
    console.error("[firecrawl-webhook] Unexpected error:", error);
    return errorResponse({
      fileName: "firecrawl-webhook/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
