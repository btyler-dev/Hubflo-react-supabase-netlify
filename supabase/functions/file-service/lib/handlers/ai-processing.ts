import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { 
  corsHeaders, 
  createSuccessResponse, 
  createValidationError,
  createErrorResponse,
  logFileInfo,
  createAgentVectorStoreName,
  formatUnknownError
} from "../utils.ts";
import { 
  OPENAI_CONFIG, 
  ENV_VARS,
  getOpenAIURL,
  getVectorStoreFileEndpoint
} from "../config.ts";

/**
 * Handles uploading text content as a file to OpenAI with optional vector store attachment
 */
export async function handleUploadTextAsFile(
  req: Request,
  openAIApiKey: string,
  body: {
    content: string;
    filename: string;
    agent_id?: string;
    organization_id?: string;
  }
): Promise<Response> {
  const { content, filename, agent_id, organization_id } = body;

  if (!content || !filename) {
    return createValidationError("Content and filename are required");
  }

  // Convert text to a file
  const textBlob = new Blob([content], { type: "text/plain" });
  const formData = new FormData();
  formData.append(
    "file",
    new File([textBlob], filename, { type: "text/plain" })
  );
  formData.append("purpose", "user_data");

  // Upload to OpenAI
  const uploadResponse = await fetch(getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.FILES), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAIApiKey}`,
    },
    body: formData,
  });

  if (!uploadResponse.ok) {
    const error = await uploadResponse.json();
    throw new Error(
      `OpenAI API error: ${uploadResponse.status} - ${
        error.error?.message || "Unknown error"
      }`
    );
  }

  const data = await uploadResponse.json();

  // Log detailed file information from OpenAI response
  logFileInfo(data, "text file upload");

  // If agent_id and organization_id are provided, try to attach to agent vector store
  if (agent_id && organization_id) {
    try {
      const vectorStoreName = createAgentVectorStoreName(agent_id);

      // Try to get or create the vector store (simplified version)
      let vectorStoreId = null;

      const listResponse = await fetch(
        getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.VECTOR_STORES),
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${openAIApiKey}`,
            "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
            "Content-Type": "application/json",
          },
        }
      );

      if (listResponse.ok) {
        const vectorStores = await listResponse.json();
        const existingStore = vectorStores.data?.find(
          (store: any) => store.name === vectorStoreName
        );

        if (existingStore) {
          vectorStoreId = existingStore.id;
        } else {
          // Create new vector store
          const createResponse = await fetch(
            getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.VECTOR_STORES),
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${openAIApiKey}`,
                "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ name: vectorStoreName }),
            }
          );

          if (createResponse.ok) {
            const newStore = await createResponse.json();
            vectorStoreId = newStore.id;
          }
        }
      }

      // Attach file to vector store if we have one
      if (vectorStoreId) {
        await fetch(
          getOpenAIURL(getVectorStoreFileEndpoint(vectorStoreId)),
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openAIApiKey}`,
              "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ file_id: data.id }),
          }
        );
      }
    } catch (vectorError: unknown) {
      const errorMessage = formatUnknownError(vectorError);
      console.log(
        `[DEBUG] Vector store processing failed for text file: ${errorMessage}`
      );
    }
  }

  return createSuccessResponse(data);
}

/**
 * Handles processing a knowledge item link for AI by uploading content to OpenAI and attaching to vector store
 */
export async function handleProcessLinkForAI(
  req: Request,
  openAIApiKey: string,
  body: {
    linkId: string;
    organizationId: string;
    agentId?: string;
  }
): Promise<Response> {
  const { linkId, organizationId, agentId } = body;

  if (!linkId || !organizationId) {
    return createValidationError("Link ID and organization ID are required");
  }

  try {
    const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
    const supabaseServiceKey = Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get the knowledge item with content
    const { data: existingItem } = await supabase
      .from("knowledge_items")
      .select("content, ai_file_id, title, description, agent_id, url")
      .eq("id", linkId)
      .single();

    // Must have content to process
    if (!existingItem?.content) {
      console.error(`[DEBUG] No content available for processing for link ${linkId}`);
      return createErrorResponse("No content available for AI processing", 400, "ERROR");
    }

    console.log(`[DEBUG] Processing content to OpenAI, length: ${existingItem.content.length}`);
    
    // Create combined content for OpenAI
    const combinedContent = `${existingItem.title}\n\n${existingItem.description ? existingItem.description + '\n\n' : ''}${existingItem.content}`;
    const filename = `link_${linkId}_${Date.now()}.txt`;

    // Upload to OpenAI
    const textBlob = new Blob([combinedContent], { type: "text/plain" });
    const formData = new FormData();
    formData.append("file", new File([textBlob], filename, { type: "text/plain" }));
    formData.append("purpose", "user_data");

    console.log(`[DEBUG] Uploading combined content to OpenAI as ${filename}`);

    const uploadResponse = await fetch(getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.FILES), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAIApiKey}`,
      },
      body: formData,
    });

    if (!uploadResponse.ok) {
      const error = await uploadResponse.json();
      console.error(`[DEBUG] OpenAI upload error:`, error);
      return createErrorResponse(
        `OpenAI error: ${error.error?.message || "Upload failed"}`,
        400,
        "PROCESSING"
      );
    }

    const fileData = await uploadResponse.json();
    
    // Log detailed file information from OpenAI response
    logFileInfo(fileData, "link content");
    
    console.log(`[DEBUG] File uploaded to OpenAI: ${fileData.id}`);

    // Now use the same vector store logic as files - call existing actions
    const isAgentSpecific = agentId || existingItem.agent_id;
    let vectorStoreResponse;

    if (isAgentSpecific) {
      // Use createAgentVectorStore action (same as files)
      console.log(`[DEBUG] Creating/finding agent vector store for agent: ${agentId || existingItem.agent_id}`);
      
      const agentVectorStoreResponse = await fetch(req.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": req.headers.get("Authorization") || "",
        },
        body: JSON.stringify({
          action: "createAgentVectorStore",
          agentId: agentId || existingItem.agent_id,
          organizationId
        })
      });

      if (!agentVectorStoreResponse.ok) {
        const error = await agentVectorStoreResponse.json();
        console.error(`[DEBUG] Failed to create/find agent vector store:`, error);
        return createErrorResponse(
          "Failed to create/find agent vector store",
          400,
          "FINALIZING"
        );
      }

      vectorStoreResponse = await agentVectorStoreResponse.json();
    } else {
      // Use createVectorStore action (same as files)
      console.log(`[DEBUG] Creating/finding organization vector store`);
      
      const orgVectorStoreResponse = await fetch(req.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": req.headers.get("Authorization") || "",
        },
        body: JSON.stringify({
          action: "createVectorStore",
          name: `org-files-${organizationId}`
        })
      });

      if (!orgVectorStoreResponse.ok) {
        const error = await orgVectorStoreResponse.json();
        console.error(`[DEBUG] Failed to create/find organization vector store:`, error);
        return createErrorResponse(
          "Failed to create/find organization vector store",
          400,
          "FINALIZING"
        );
      }

      vectorStoreResponse = await orgVectorStoreResponse.json();
    }

    const vectorStoreId = vectorStoreResponse.id;
    console.log(`[DEBUG] Got vector store ID: ${vectorStoreId}`);

    // Use attachFile action (same as files)
    console.log(`[DEBUG] Attaching file ${fileData.id} to vector store ${vectorStoreId}`);
    
    const attachResponse = await fetch(req.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": req.headers.get("Authorization") || "",
      },
      body: JSON.stringify({
        action: "attachFile",
        vectorStoreId,
        fileId: fileData.id
      })
    });

    if (!attachResponse.ok) {
      const error = await attachResponse.json();
      console.error(`[DEBUG] Failed to attach file to vector store:`, error);
      return createErrorResponse(
        "Failed to attach file to vector store",
        400,
        "FINALIZING"
      );
    }

    // Update database with AI processing status
    const { error: updateError } = await supabase
      .from("knowledge_items")
      .update({
        ai_processed: true,
        ai_file_id: fileData.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", linkId);

    if (updateError) {
      console.error(`[DEBUG] Failed to update AI processing status:`, updateError);
      // Continue anyway since the file is already uploaded and attached
    } else {
      console.log(`[DEBUG] Updated knowledge item with AI file ID: ${fileData.id}`);
    }

    console.log(`[DEBUG] Link processed successfully for AI: ${fileData.id}`);
    return createSuccessResponse({
      success: true,
      fileId: fileData.id,
      stage: "COMPLETED"
    });

  } catch (error) {
    console.error("[ERROR] Error processing link for AI:", error);
    const errorMessage = formatUnknownError(error);
    
    return createErrorResponse(errorMessage, 500, "ERROR");
  }
} 