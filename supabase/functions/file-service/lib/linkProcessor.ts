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

// Function to crawl website using firecrawl-crawl edge function with timeout protection
async function crawlWebsite(url: string, pages: number = 1): Promise<{ success: boolean; content?: string; error?: string }> {
  // P0 FIX: Function timeout protection to prevent hanging indefinitely
  const OVERALL_TIMEOUT = 60000; // 60 seconds overall timeout
  const abortController = new AbortController();
  
  const timeoutId = setTimeout(() => {
    abortController.abort();
  }, OVERALL_TIMEOUT);
  
  try {
    const { projectId, supabaseAnonKey, supabaseServiceKey } = getSupabaseProjectInfo();
    
    // Call firecrawl-crawl edge function (use anon key for edge function calls)
    const crawlResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-crawl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseAnonKey}`
      },
      body: JSON.stringify({ 
        url, 
        limit: pages,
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
      }),
      signal: abortController.signal
    });

    if (!crawlResponse.ok) {
      const errorText = await crawlResponse.text();
      console.error(`[linkProcessor] Firecrawl crawl failed:`, errorText);
      return { success: false, error: `Crawl request failed: ${crawlResponse.status}` };
    }

    const crawlResult = await crawlResponse.json();
    
    if (!crawlResult.success) {
      console.error(`[linkProcessor] Firecrawl error:`, crawlResult.error);
      return { success: false, error: crawlResult.error || "Crawl failed" };
    }

    // Check if we got a crawl ID (async crawl)
    if (crawlResult.crawl_id) {
      console.log(`[linkProcessor] Got crawl ID: ${crawlResult.crawl_id}, polling for completion...`);
      
      // Poll for completion with timeout protection
      const maxAttempts = 15; // 45 seconds total
      let attempts = 0;
      
      while (attempts < maxAttempts) {
        // Check if we've been aborted
        if (abortController.signal.aborted) {
          throw new Error("Operation timed out");
        }
        
        await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds
        
        // Use service role key for firecrawl-status since we enabled JWT verification
        const statusResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-status`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`
          },
          body: JSON.stringify({ crawl_id: crawlResult.crawl_id }),
          signal: abortController.signal
        });

        if (!statusResponse.ok) {
          console.error(`[linkProcessor] Status check failed:`, statusResponse.status);
          attempts++;
          continue;
        }

        const statusResult = await statusResponse.json();
        console.log(`[linkProcessor] Crawl status (attempt ${attempts + 1}):`, statusResult.status);
        
        if (statusResult.status === 'completed' && statusResult.data) {
          // Extract content from completed crawl
          const pages = statusResult.data;
          const allContent = pages
            .map((page: any) => page.markdown || page.content || '')
            .filter((content: string) => content.trim().length > 0)
            .join('\n\n---\n\n');
          
          if (allContent && allContent.length > 50) {
            return { success: true, content: allContent };
          } else {
            return { success: false, error: "No content extracted from website" };
          }
        }
        
        if (statusResult.status === 'failed') {
          console.error(`[linkProcessor] Crawl failed: ${statusResult.error || "Unknown error"}`);
          return { success: false, error: `Crawl failed: ${statusResult.error || "Unknown error"}` };
        }
        
        attempts++;
      }
      
      if (attempts >= maxAttempts) {
        return { success: false, error: "Timeout while waiting for crawl to complete" };
      }
    }
    
    return { success: false, error: "No content extracted from website" };
    
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`[linkProcessor] Crawl operation timed out after ${OVERALL_TIMEOUT}ms`);
      return { success: false, error: "Crawl operation timed out" };
    }
    console.error(`[linkProcessor] Error during crawl:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to crawl website" 
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Main function to process link content (simplified - only crawling and content storage)
export async function processLinkContent(
  options: ProcessLinkOptions
): Promise<ProcessLinkResult> {
  const { url, linkId, title, description, pages = 1 } = options;
  
  try {
    console.log(`[linkProcessor] Processing link: ${url} (${linkId}) - ${pages} pages`);
    
    // Stage 1: Crawl website
    const crawlResult = await crawlWebsite(url, pages);
    if (!crawlResult.success || !crawlResult.content) {
      return { 
        success: false, 
        error: crawlResult.error || "Failed to extract content from website",
        stage: "CRAWLING"
      };
    }
    
    console.log(`[linkProcessor] Crawled content length: ${crawlResult.content.length}`);
    
    // P0 FIX: Database transaction to prevent data corruption from partial updates
    const { supabaseUrl, supabaseServiceKey } = getSupabaseProjectInfo();
    try {
      // Use service role key for database updates (privileged operation)
      const supabase = createClient(supabaseUrl, supabaseServiceKey);
      
      // Execute database update within a transaction for data consistency
      const { error: updateError } = await supabase.rpc('update_link_content_transactional', {
        link_id: linkId,
        new_content: crawlResult.content,
        updated_timestamp: new Date().toISOString()
      });
      
      if (updateError) {
        // Fallback to direct update if RPC doesn't exist (backward compatibility)
        console.log(`[linkProcessor] RPC not available, using direct update:`, updateError.message);
        const { error: directUpdateError } = await supabase
          .from("knowledge_items")
          .update({ 
            content: crawlResult.content,
            updated_at: new Date().toISOString()
          })
          .eq("id", linkId);
        
        if (directUpdateError) {
          console.error(`[linkProcessor] Failed to update database with content:`, directUpdateError);
          return { 
            success: false, 
            error: "Failed to store crawled content",
            stage: "PROCESSING"
          };
        } else {
          console.log(`[linkProcessor] Updated database with crawled content (direct update)`);
        }
      } else {
        console.log(`[linkProcessor] Updated database with crawled content (transactional)`);
      }
    } catch (dbError) {
      console.error(`[linkProcessor] Database update error:`, dbError);
      return { 
        success: false, 
        error: "Database error while storing content",
        stage: "PROCESSING"
      };
    }
    
    console.log(`[linkProcessor] Successfully crawled and stored content for link ${linkId}`);
    return { 
      success: true, 
      stage: "COMPLETED",
      content: crawlResult.content
    };
    
  } catch (error) {
    console.error(`[linkProcessor] Unexpected error:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Unexpected error",
      stage: "ERROR"
    };
  }
} 