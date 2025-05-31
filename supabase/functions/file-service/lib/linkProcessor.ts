// Link Processing Module for crawling websites and storing in vector stores
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

interface ProcessLinkOptions {
  url: string;
  linkId: string;
  title: string;
  description?: string;
  organizationId: string;
  agentId?: string;
  pages?: number;
}

interface ProcessLinkResult {
  success: boolean;
  error?: string;
  stage?: string;
  content?: string;
  crawl_id?: string;
}

// Get Supabase project info from environment
function getSupabaseProjectInfo() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  
  if (!supabaseUrl) {
    throw new Error("SUPABASE_URL environment variable is not set");
  }
  
  if (!supabaseAnonKey) {
    throw new Error("SUPABASE_ANON_KEY environment variable is not set");
  }
  
  if (!supabaseServiceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is not set");
  }
  
  const projectIdMatch = supabaseUrl.match(/https:\/\/([^.]+)/);
  if (!projectIdMatch || !projectIdMatch[1]) {
    throw new Error(`Invalid SUPABASE_URL format: ${supabaseUrl}`);
  }
  
  const projectId = projectIdMatch[1];
  
  return { projectId, supabaseUrl, supabaseAnonKey, supabaseServiceKey };
}

// Main function to process link content using webhook-based crawling
export async function processLinkContent(
  options: ProcessLinkOptions
): Promise<ProcessLinkResult> {
  const { url, linkId, title, description, organizationId, agentId, pages = 1 } = options;
  
  try {
    console.log(`[linkProcessor] Processing link: ${url} (${linkId}) - ${pages} pages`);
    
    const { projectId, supabaseAnonKey, supabaseServiceKey } = getSupabaseProjectInfo();
    
    // Call firecrawl-crawl edge function with webhook configuration
    const crawlResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-crawl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseAnonKey}`
      },
      body: JSON.stringify({ 
        url, 
        limit: pages,
        linkId,
        organizationId,
        agentId,
        scrapeOptions: {
          // Timeout handling - addresses engineer feedback about hanging requests
          timeout: 30000,  // 30 seconds timeout
          
          // Format optimization - only get what we need
          formats: ["markdown"],
          
          // Content optimization - reduce response size and improve quality
          removeBase64Images: true,     // Prevent huge base64 images in content
          onlyMainContent: true,        // Skip headers, navs, footers, etc.
          blockAds: true,              // Remove ads and cookie popups
          
          // Additional optimizations
          waitFor: 2000,               // Wait 2 seconds for page to load
          mobile: false                // Use desktop version
        }
      })
    });

    if (!crawlResponse.ok) {
      const errorText = await crawlResponse.text();
      console.error(`[linkProcessor] Firecrawl crawl failed:`, errorText);
      return { success: false, error: `Crawl request failed: ${crawlResponse.status}`, stage: "CRAWLING" };
    }

    const crawlResult = await crawlResponse.json();
    
    if (!crawlResult.success) {
      console.error(`[linkProcessor] Firecrawl error:`, crawlResult.error);
      return { success: false, error: crawlResult.error || "Crawl failed", stage: "CRAWLING" };
    }

    // Store crawl_id and set status to 'crawling' - webhook will handle completion
    if (crawlResult.id) {
      console.log(`[linkProcessor] Got crawl ID: ${crawlResult.id}, storing and setting status to crawling`);
      
      const supabase = createClient(Deno.env.get("SUPABASE_URL")!, supabaseServiceKey);
      
      const { error: updateError } = await supabase
        .from("knowledge_items")
        .update({
          crawl_id: crawlResult.id,
          crawl_status: "crawling",
          updated_at: new Date().toISOString()
        })
        .eq("id", linkId);

      if (updateError) {
        console.error(`[linkProcessor] Failed to update knowledge item with crawl_id:`, updateError);
        return { 
          success: false, 
          error: "Failed to store crawl tracking information",
          stage: "PROCESSING"
        };
      }

      console.log(`[linkProcessor] Successfully started crawl for link ${linkId}, crawl_id: ${crawlResult.id}`);
      return { 
        success: true, 
        stage: "CRAWLING",
        crawl_id: crawlResult.id
      };
    }
    
    return { success: false, error: "No crawl ID received from Firecrawl", stage: "CRAWLING" };
    
  } catch (error) {
    console.error(`[linkProcessor] Unexpected error:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unexpected error",
      stage: "ERROR"
    };
  }
} 