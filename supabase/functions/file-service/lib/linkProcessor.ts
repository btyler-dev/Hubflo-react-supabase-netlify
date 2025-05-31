// Link Processing Module for crawling websites and storing in vector stores
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface ProcessLinkOptions {
  url: string;
  linkId: string;
  title: string;
  description?: string;
  organizationId: string;
  agentId?: string;
}

interface ProcessLinkResult {
  success: boolean;
  fileId?: string;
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

// Call firecrawl to get website content
async function crawlWebsite(url: string): Promise<{ success: boolean; content?: string; error?: string }> {
  try {
    console.log(`[linkProcessor] Starting crawl for URL: ${url}`);
    
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    const { projectId, supabaseAnonKey } = getSupabaseProjectInfo();
    
    // Call firecrawl-crawl edge function (use anon key for edge function calls)
    const crawlResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-crawl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseAnonKey}`
      },
      body: JSON.stringify({ url, limit: 10 })
    });
    
    if (!crawlResponse.ok) {
      const errorText = await crawlResponse.text();
      console.error(`[linkProcessor] Firecrawl failed: ${crawlResponse.status} - ${errorText}`);
      return { success: false, error: `Failed to crawl website: ${errorText}` };
    }
    
    const crawlResult = await crawlResponse.json();
    
    if (!crawlResult.success) {
      return { success: false, error: crawlResult.error || "Failed to initiate crawl" };
    }
    
    // Check if we have immediate data (some crawls return data immediately)
    if (crawlResult.data && Array.isArray(crawlResult.data) && crawlResult.data.length > 0) {
      console.log(`[linkProcessor] Crawl returned immediate results`);
      
      // Extract markdown content from results
      const allContent = crawlResult.data
        .filter((item: any) => item.markdown)
        .map((item: any) => item.markdown)
        .join("\n\n---\n\n");
      
      if (allContent && allContent.length > 50) {
        return { success: true, content: allContent };
      }
    }
    
    // If we have a crawl ID, poll for completion
    if (crawlResult.id) {
      console.log(`[linkProcessor] Crawl initiated with ID: ${crawlResult.id}, polling for completion`);
      
      let isCompleted = false;
      let attempts = 0;
      const maxAttempts = 15; // Maximum polling attempts
      
      while (!isCompleted && attempts < maxAttempts) {
        console.log(`[linkProcessor] Polling attempt ${attempts + 1}/${maxAttempts} for crawl ${crawlResult.id}`);
        
        // Wait before polling (except first attempt)
        if (attempts > 0) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
        
        const statusResponse = await fetch(`https://${projectId}.supabase.co/functions/v1/firecrawl-status/${crawlResult.id}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseAnonKey}`
          }
        });
        
        if (!statusResponse.ok) {
          const errorText = await statusResponse.text();
          console.error(`[linkProcessor] Status check failed: ${statusResponse.status} - ${errorText}`);
          return { success: false, error: `Failed to check crawl status: ${errorText}` };
        }
        
        const statusResult = await statusResponse.json();
        console.log(`[linkProcessor] Crawl status: ${statusResult.status}, ${statusResult.completed || 0}/${statusResult.total || 0}`);
        
        if (statusResult.status === 'completed' && statusResult.data && statusResult.data.length > 0) {
          console.log(`[linkProcessor] Crawl completed successfully`);
          
          // Extract markdown content from all crawled pages
          const allContent = statusResult.data
            .filter((item: any) => item.markdown)
            .map((item: any) => item.markdown)
            .join("\n\n---\n\n");
          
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
    console.error(`[linkProcessor] Error during crawl:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to crawl website" 
    };
  }
}

// Main function to process link content
export async function processLinkContent(
  options: ProcessLinkOptions
): Promise<ProcessLinkResult> {
  const { url, linkId, title, description, organizationId, agentId } = options;
  
  try {
    console.log(`[linkProcessor] Processing link: ${url} (${linkId})`);
    
    // Stage 1: Crawl website
    const crawlResult = await crawlWebsite(url);
    if (!crawlResult.success || !crawlResult.content) {
      return { 
        success: false, 
        error: crawlResult.error || "Failed to extract content from website",
        stage: "CRAWLING"
      };
    }
    
    console.log(`[linkProcessor] Crawled content length: ${crawlResult.content.length}`);
    
    // Stage 2: Update database with crawled content
    const { supabaseUrl, supabaseAnonKey, supabaseServiceKey } = getSupabaseProjectInfo();
    if (supabaseUrl && supabaseServiceKey) {
      try {
        // Use service role key for database updates (privileged operation)
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        const { error: updateError } = await supabase
          .from("knowledge_items")
          .update({ 
            content: crawlResult.content,
            updated_at: new Date().toISOString()
          })
          .eq("id", linkId);
        
        if (updateError) {
          console.error(`[linkProcessor] Failed to update database with content:`, updateError);
        } else {
          console.log(`[linkProcessor] Updated database with crawled content`);
        }
      } catch (dbError) {
        console.error(`[linkProcessor] Database update error:`, dbError);
        // Continue processing even if db update fails
      }
    }
    
    // Stage 3: Create combined content for OpenAI
    const combinedContent = `${title}\n\n${description ? description + '\n\n' : ''}${crawlResult.content}`;
    const filename = `link_${linkId}_${Date.now()}.txt`;
    
    // Stage 4: Upload to OpenAI
    const openAIApiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAIApiKey) {
      return { success: false, error: "OpenAI API key not configured", stage: "PROCESSING" };
    }
    
    // Convert text to file for OpenAI
    const textBlob = new Blob([combinedContent], { type: "text/plain" });
    const formData = new FormData();
    formData.append("file", new File([textBlob], filename, { type: "text/plain" }));
    formData.append("purpose", "assistants");
    
    console.log(`[linkProcessor] Uploading to OpenAI as ${filename}`);
    
    const uploadResponse = await fetch("https://api.openai.com/v1/files", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
      },
      body: formData,
    });
    
    if (!uploadResponse.ok) {
      const error = await uploadResponse.json();
      console.error(`[linkProcessor] OpenAI upload error:`, error);
      return { 
        success: false, 
        error: `OpenAI error: ${error.error?.message || "Upload failed"}`,
        stage: "PROCESSING"
      };
    }
    
    const fileData = await uploadResponse.json();
    console.log(`[linkProcessor] File uploaded to OpenAI: ${fileData.id}`);
    
    // Stage 5: Attach to appropriate vector store
    const vectorStoreName = agentId 
      ? `agent-files-${agentId}`
      : `org-files-${organizationId}`;
    
    // Get or create vector store
    let vectorStoreId = await getOrCreateVectorStore(vectorStoreName, openAIApiKey);
    if (!vectorStoreId) {
      return { 
        success: false, 
        error: "Failed to get or create vector store",
        stage: "FINALIZING"
      };
    }
    
    // Attach file to vector store
    const attachSuccess = await attachFileToVectorStore(vectorStoreId, fileData.id, openAIApiKey);
    if (!attachSuccess) {
      return { 
        success: false, 
        error: "Failed to attach file to vector store",
        stage: "FINALIZING"
      };
    }
    
    console.log(`[linkProcessor] Successfully processed link ${linkId}`);
    return { 
      success: true, 
      fileId: fileData.id,
      stage: "COMPLETED",
      content: crawlResult.content // Return content for confirmation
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

// Helper function to get or create vector store
async function getOrCreateVectorStore(name: string, apiKey: string): Promise<string | null> {
  try {
    // List existing vector stores
    const listResponse = await fetch("https://api.openai.com/v1/vector_stores", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "OpenAI-Beta": "assistants=v2",
        "Content-Type": "application/json",
      },
    });
    
    if (listResponse.ok) {
      const vectorStores = await listResponse.json();
      const existingStore = vectorStores.data?.find((store: any) => store.name === name);
      
      if (existingStore) {
        console.log(`[linkProcessor] Found existing vector store: ${existingStore.id}`);
        return existingStore.id;
      }
    }
    
    // Create new vector store
    const createResponse = await fetch("https://api.openai.com/v1/vector_stores", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "OpenAI-Beta": "assistants=v2",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });
    
    if (createResponse.ok) {
      const newStore = await createResponse.json();
      console.log(`[linkProcessor] Created new vector store: ${newStore.id}`);
      return newStore.id;
    }
    
    return null;
  } catch (error) {
    console.error(`[linkProcessor] Error managing vector store:`, error);
    return null;
  }
}

// Helper function to attach file to vector store
async function attachFileToVectorStore(
  vectorStoreId: string, 
  fileId: string, 
  apiKey: string
): Promise<boolean> {
  try {
    const attachResponse = await fetch(
      `https://api.openai.com/v1/vector_stores/${vectorStoreId}/files`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "OpenAI-Beta": "assistants=v2",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ file_id: fileId }),
      }
    );
    
    if (attachResponse.ok) {
      console.log(`[linkProcessor] File attached to vector store successfully`);
      return true;
    }
    
    const error = await attachResponse.json();
    console.error(`[linkProcessor] Failed to attach file:`, error);
    return false;
    
  } catch (error) {
    console.error(`[linkProcessor] Error attaching file:`, error);
    return false;
  }
} 