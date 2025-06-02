import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { 
  corsHeaders, 
  createSuccessResponse, 
  createValidationError,
  validateRequiredFields,
  createOrgVectorStoreName,
  createAgentVectorStoreName,
  extractOrgIdFromVectorStoreName,
  extractAgentIdFromVectorStoreName,
  handleListingNotPermitted,
  createEmptyListResponse
} from "../utils.ts";
import { 
  OPENAI_CONFIG, 
  ENV_VARS, 
  DATABASE_CONFIG,
  getOpenAIURL,
  getVectorStoreFileEndpoint
} from "../config.ts";

/**
 * Handles creating or finding an organization vector store
 */
export async function handleCreateVectorStore(
  openAIApiKey: string,
  name: string
): Promise<Response> {
  if (!name) {
    return createValidationError("Vector store name is required");
  }

  // Try to get existing vector store first
  try {
    console.log(
      `[DEBUG] Listing vector stores to check for existing store named: ${name}`
    );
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
        (store: any) => store.name === name
      );

      if (existingStore) {
        console.log(
          `[DEBUG] Found existing vector store: ${existingStore.id}`
        );

        // Store mapping in database for existing store
        try {
          const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
          const supabaseServiceKey = Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);
          
          if (supabaseUrl && supabaseServiceKey) {
            const supabase = createClient(supabaseUrl, supabaseServiceKey);
            
            // Extract organization ID from name using extracted utility
            const organizationId = extractOrgIdFromVectorStoreName(name);
            if (organizationId) {
              
              // Check if mapping already exists
              const { data: existingMapping } = await supabase
                .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
                .select("id")
                .eq("organization_id", organizationId)
                .is("agent_id", null)
                .eq("vector_store_id", existingStore.id)
                .single();

              if (!existingMapping) {
                console.log(`[DEBUG] Storing vector store mapping for organization: ${organizationId}`);
                const { error: insertError } = await supabase
                  .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
                  .insert({
                    organization_id: organizationId,
                    agent_id: null,
                    vector_store_id: existingStore.id,
                    created_at: new Date().toISOString(),
                  });

                if (insertError) {
                  console.error(`[DEBUG] Failed to store vector store mapping:`, insertError);
                } else {
                  console.log(`[DEBUG] Vector store mapping stored successfully`);
                }
              }
            }
          }
        } catch (mappingError) {
          console.error(`[DEBUG] Error storing vector store mapping:`, mappingError);
          // Continue anyway - the vector store itself is working
        }

        return createSuccessResponse(existingStore);
      }
    }
  } catch (fetchError) {
    console.error("[ERROR] Error fetching vector stores:", fetchError);
  }

  // Create new vector store
  try {
    console.log(`[DEBUG] Creating new vector store: ${name}`);
    const createResponse = await fetch(
      getOpenAIURL(OPENAI_CONFIG.ENDPOINTS.VECTOR_STORES),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      }
    );

    if (!createResponse.ok) {
      const error = await createResponse.json();
      throw new Error(
        `OpenAI API error: ${createResponse.status} - ${
          error.error?.message || "Unknown error"
        }`
      );
    }

    const data = await createResponse.json();
    console.log(`[DEBUG] Vector store created: ${data.id}`);

    // Store mapping in database for new store
    try {
      const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
      const supabaseServiceKey = Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);
      
      if (supabaseUrl && supabaseServiceKey) {
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        
        // Extract organization ID from name using extracted utility
        const organizationId = extractOrgIdFromVectorStoreName(name);
        if (organizationId) {
          
          console.log(`[DEBUG] Storing vector store mapping for organization: ${organizationId}`);
          const { error: insertError } = await supabase
            .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
            .insert({
              organization_id: organizationId,
              agent_id: null,
              vector_store_id: data.id,
              created_at: new Date().toISOString(),
            });

          if (insertError) {
            console.error(`[DEBUG] Failed to store vector store mapping:`, insertError);
          } else {
            console.log(`[DEBUG] Vector store mapping stored successfully`);
          }
        }
      }
    } catch (mappingError) {
      console.error(`[DEBUG] Error storing vector store mapping:`, mappingError);
      // Continue anyway - the vector store itself is working
    }

    return createSuccessResponse(data);
  } catch (createError) {
    console.error("[ERROR] Error creating vector store:", createError);
    throw createError;
  }
}

/**
 * Handles creating or finding an agent-specific vector store
 */
export async function handleCreateAgentVectorStore(
  openAIApiKey: string,
  agentId: string,
  organizationId: string
): Promise<Response> {
  const vectorStoreName = createAgentVectorStoreName(agentId);

  // Try to get existing vector store first
  try {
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
        console.log(
          `[DEBUG] Found existing agent vector store: ${existingStore.id}`
        );

        // Store mapping in database for existing agent store
        try {
          const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
          const supabaseServiceKey = Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);
          
          if (supabaseUrl && supabaseServiceKey) {
            const supabase = createClient(supabaseUrl, supabaseServiceKey);
            
            // Check if mapping already exists
            const { data: existingMapping } = await supabase
              .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
              .select("id")
              .eq("organization_id", organizationId)
              .eq("agent_id", agentId)
              .eq("vector_store_id", existingStore.id)
              .single();

            if (!existingMapping) {
              console.log(`[DEBUG] Storing agent vector store mapping for agent: ${agentId}`);
              const { error: insertError } = await supabase
                .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
                .insert({
                  organization_id: organizationId,
                  agent_id: agentId,
                  vector_store_id: existingStore.id,
                  created_at: new Date().toISOString(),
                });

              if (insertError) {
                console.error(`[DEBUG] Failed to store agent vector store mapping:`, insertError);
              } else {
                console.log(`[DEBUG] Agent vector store mapping stored successfully`);
              }
            }
          }
        } catch (mappingError) {
          console.error(`[DEBUG] Error storing agent vector store mapping:`, mappingError);
          // Continue anyway - the vector store itself is working
        }

        return createSuccessResponse(existingStore);
      }
    }
  } catch (fetchError) {
    console.error("[ERROR] Error fetching agent vector stores:", fetchError);
  }

  // Create new agent vector store
  try {
    console.log(`[DEBUG] Creating new agent vector store: ${vectorStoreName}`);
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

    if (!createResponse.ok) {
      const error = await createResponse.json();
      throw new Error(
        `OpenAI API error: ${createResponse.status} - ${
          error.error?.message || "Unknown error"
        }`
      );
    }

    const data = await createResponse.json();
    console.log(`[DEBUG] Agent vector store created: ${data.id}`);

    // Store mapping in database for new agent store
    try {
      const supabaseUrl = Deno.env.get(ENV_VARS.SUPABASE_URL);
      const supabaseServiceKey = Deno.env.get(ENV_VARS.SUPABASE_SERVICE_ROLE_KEY);
      
      if (supabaseUrl && supabaseServiceKey) {
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        
        console.log(`[DEBUG] Storing agent vector store mapping for agent: ${agentId}`);
        const { error: insertError } = await supabase
          .from(DATABASE_CONFIG.TABLES.VECTOR_STORE_MAPPINGS)
          .insert({
            organization_id: organizationId,
            agent_id: agentId,
            vector_store_id: data.id,
            created_at: new Date().toISOString(),
          });

        if (insertError) {
          console.error(`[DEBUG] Failed to store agent vector store mapping:`, insertError);
        } else {
          console.log(`[DEBUG] Agent vector store mapping stored successfully`);
        }
      }
    } catch (mappingError) {
      console.error(`[DEBUG] Error storing agent vector store mapping:`, mappingError);
      // Continue anyway - the vector store itself is working
    }

    return createSuccessResponse(data);
  } catch (createError) {
    console.error("[ERROR] Error creating agent vector store:", createError);
    throw createError;
  }
}

/**
 * Handles attaching a file to a vector store
 */
export async function handleAttachFile(
  openAIApiKey: string,
  vectorStoreId: string,
  fileId: string
): Promise<Response> {
  if (!vectorStoreId || !fileId) {
    return createValidationError("Vector store ID and file ID are required");
  }

  try {
    const attachResponse = await fetch(
      getOpenAIURL(getVectorStoreFileEndpoint(vectorStoreId)),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ file_id: fileId }),
      }
    );

    if (!attachResponse.ok) {
      const error = await attachResponse.json();
      throw new Error(
        `OpenAI API error: ${attachResponse.status} - ${
          error.error?.message || "Unknown error"
        }`
      );
    }

    const data = await attachResponse.json();
    console.log(`[DEBUG] File ${fileId} attached to vector store ${vectorStoreId}`);
    
    return createSuccessResponse(data);
  } catch (error) {
    console.error("[ERROR] Error attaching file to vector store:", error);
    throw error;
  }
}

/**
 * Handles listing files in a vector store
 */
export async function handleListFilesInVectorStore(
  openAIApiKey: string,
  vectorStoreId: string
): Promise<Response> {
  if (!vectorStoreId) {
    return createValidationError("Vector store ID is required");
  }

  try {
    const listResponse = await fetch(
      getOpenAIURL(getVectorStoreFileEndpoint(vectorStoreId)),
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${openAIApiKey}`,
          "OpenAI-Beta": OPENAI_CONFIG.HEADERS.ASSISTANTS_BETA,
          "Content-Type": "application/json",
        },
      }
    );

    if (!listResponse.ok) {
      // Handle 403 errors gracefully for file listing
      if (listResponse.status === 403) {
        return handleListingNotPermitted(vectorStoreId);
      }

      const error = await listResponse.json();
      throw new Error(
        `OpenAI API error: ${listResponse.status} - ${
          error.error?.message || "Unknown error"
        }`
      );
    }

    const data = await listResponse.json();
    return createSuccessResponse(data);
  } catch (error: unknown) {
    console.error("[ERROR] Error listing files in vector store:", error);
    const errorMessage =
      error instanceof Error ? error.message : String(error);

    // Return empty list on error to prevent breaking the UI
    return createEmptyListResponse(errorMessage);
  }
} 