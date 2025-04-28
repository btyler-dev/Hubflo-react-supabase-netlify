import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

// Use the proper type from the database types
type TemplateAgent = Tables<"agents">;

// Memoize the Supabase URLs and keys
const getSupabaseUrls = (() => {
  // Cache the computed values
  let supabaseUrl: string | undefined;
  let functionsUrl: string | undefined;
  let anonKey: string | undefined;

  return () => {
    // Return cached values if already computed
    if (supabaseUrl && functionsUrl && anonKey) {
      return { supabaseUrl, functionsUrl, anonKey };
    }

    // Compute values once
    supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    functionsUrl = supabaseUrl?.replace("supabase.co", "functions.supabase.co");
    anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    return { supabaseUrl, functionsUrl, anonKey };
  };
})();

// Cache for template agent data
interface TemplateCache {
  timestamp: number;
  data: Tables<"agents">[];
}

// Cache storage with 5-minute expiration
let templateAgentCache: TemplateCache | null = null;
const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

// Cache for API calls with specific search parameters
const recentSearchCache: Map<
  string,
  {
    timestamp: number;
    result: {
      data?: unknown[];
      conversationCounts?: Record<string, number>;
      error?: unknown;
    };
  }
> = new Map();

// Cache for regular agent data
interface AgentCache {
  timestamp: number;
  data: Tables<"agents">[];
}

// Cache storage for regular agents with 5-minute expiration
let agentCache: AgentCache | null = null;

export const fetchTemplateAgents = async (
  params: { is_template?: boolean; search?: string; category?: string } = {
    is_template: true,
  }
) => {
  try {
    const { functionsUrl, anonKey } = getSupabaseUrls();

    if (!functionsUrl) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    // If we're fetching all templates (no search/category filter) and we have a valid cache, use it
    const isBasicFetch =
      params.is_template === true && !params.search && !params.category;
    if (
      isBasicFetch &&
      templateAgentCache &&
      Date.now() - templateAgentCache.timestamp < CACHE_EXPIRY_MS
    ) {
      console.log("[templateService] Using cached template agents");
      return { data: templateAgentCache.data };
    }

    // Check for recent identical search in cache
    const cacheKey = JSON.stringify(params);
    const cachedSearch = recentSearchCache.get(cacheKey);
    if (cachedSearch && Date.now() - cachedSearch.timestamp < CACHE_EXPIRY_MS) {
      console.log("[templateService] Using cached search result");
      return cachedSearch.result;
    }

    const response = await fetch(`${functionsUrl}/agent-service`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify(params),
    });

    const result = await response.json();

    // Cache the result
    if (!result.error) {
      // Store in recent search cache
      recentSearchCache.set(cacheKey, {
        timestamp: Date.now(),
        result,
      });

      // If this is a basic fetch, update the template cache
      if (isBasicFetch) {
        templateAgentCache = {
          timestamp: Date.now(),
          data: result.data || [],
        };
      }

      // Clean up old cache entries (keep the cache size reasonable)
      if (recentSearchCache.size > 20) {
        const now = Date.now();
        for (const [key, value] of recentSearchCache.entries()) {
          if (now - value.timestamp > CACHE_EXPIRY_MS) {
            recentSearchCache.delete(key);
          }
        }
      }
    }

    if (result.error) {
      console.error(
        "Error fetching template agents (edge function):",
        result.error
      );
    }

    return result;
  } catch (error: unknown) {
    console.error("Error fetching template agents (edge function):", error);
    return { error };
  }
};

// Clear the cache - useful when templates might have been updated
export const clearTemplateCache = () => {
  templateAgentCache = null;
  recentSearchCache.clear();
  console.log("[templateService] Template cache cleared");
};

export const createAgentFromTemplate = async (
  templateData: TemplateAgent,
  organizationId: string,
  userId: string
) => {
  try {
    console.log("Creating agent from template:", templateData.title);

    // Extract fields that should be kept from the original template
    const {
      id: templateId,
      is_template,
      public_id,
      ...templateFields
    } = templateData;

    // Create a new agent based on the template
    const { data: newAgent, error } = await supabase
      .from("agents")
      .insert({
        ...templateFields,
        organization_id: organizationId,
        created_by: userId,
        is_template: false,
        category: templateFields.category || "unknown", // Default to 'unknown' if no category
        banner: templateFields.banner || null, // Make sure banner is copied from the template
        // Generate a new public_id instead of copying from the template
        public_id: crypto.randomUUID(),
      })
      .select("*")
      .single();

    if (error) {
      console.error("Error creating agent from template:", error);
      return { error };
    }

    // Copy form fields if any exist
    try {
      const { data: formFields } = await supabase
        .from("form_fields")
        .select("*")
        .eq("agent_id", templateId);

      if (formFields && formFields.length > 0) {
        console.log(`Copying ${formFields.length} form fields from template`);

        const formFieldsToInsert = formFields.map((field) => {
          // Exclude the id from the original field
          const { id, agent_id, ...fieldData } = field;

          // Return a new field object with the new agent_id
          return {
            ...fieldData,
            agent_id: newAgent.id,
          };
        });

        const { error: formFieldsError } = await supabase
          .from("form_fields")
          .insert(formFieldsToInsert);

        if (formFieldsError) {
          console.error("Error copying form fields:", formFieldsError);
          // Continue anyway, as the agent was created successfully
        }
      }
    } catch (formFieldsErr) {
      console.error("Error handling form fields:", formFieldsErr);
      // Continue anyway, as the agent was created successfully
    }

    // Clear the cache since templates may have changed
    clearTemplateCache();

    return { data: newAgent };
  } catch (error) {
    console.error("Exception in createAgentFromTemplate:", error);
    return { error };
  }
};

/**
 * Creates a new template agent
 */
export const createTemplateAgent = async (
  templateData: Partial<TemplateAgent> & {
    title: string;
    created_by: string;
    organization_id: string;
  }
) => {
  try {
    // Make sure we're creating a template
    const agentData = {
      ...templateData,
      is_template: true,
      public_id: crypto.randomUUID(), // Generate UUID for public access
      is_active: true,
      category: templateData.category || "unknown", // Default to 'unknown' if no category
      banner: templateData.banner || null, // Make sure banner is null if not provided
    };

    const { data, error } = await supabase
      .from("agents")
      .insert(agentData)
      .select("*")
      .single();

    if (error) {
      console.error("Error creating template agent:", error);
      return { error };
    }

    // Clear the cache since templates have changed
    clearTemplateCache();

    return { data };
  } catch (error: unknown) {
    console.error("Error creating template agent:", error);
    return { error };
  }
};

// Add the banners to the template agents
export const updateTemplateAgentBanners = async () => {
  try {
    // Update CPA Firms template with the tax form image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/f01a31b6-aaa4-4eb7-8831-868203cc4044.png",
      })
      .eq("title", "Lead Generation – CPA Firms")
      .eq("is_template", true);

    // Update General Law Firm template with the scales of justice image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/3a2f3bd0-41de-48a9-a33d-683d10bec9d8.png",
      })
      .eq("title", "Lead Generation – General Law Firm")
      .eq("is_template", true);

    // Update Immigration Law template with the passport image
    await supabase
      .from("agents")
      .update({
        banner: "/lovable-uploads/2fdff863-ca1c-46ff-b1c7-b570fd70f17c.png",
      })
      .eq("title", "Lead Generation – Immigration Law")
      .eq("is_template", true);

    // Clear the cache since templates have changed
    clearTemplateCache();

    return { success: true };
  } catch (error) {
    console.error("Error updating template banners:", error);
    return { error };
  }
};

export const fetchAgents = async (
  organizationId: string,
  params: { search?: string; includeConversationCounts?: boolean } = {}
) => {
  try {
    const isBasicFetch = !params.search;

    // If we're fetching all agents (no search filter) and we have a valid cache, use it
    if (
      isBasicFetch &&
      agentCache &&
      Date.now() - agentCache.timestamp < CACHE_EXPIRY_MS
    ) {
      console.log("[templateService] Using cached agents");
      // Return the cached data with empty conversation counts if not in cache
      const cachedResult = recentSearchCache.get(
        `agents_${organizationId}_${JSON.stringify(params)}`
      )?.result;
      return {
        data: agentCache.data,
        conversationCounts: cachedResult?.conversationCounts || {},
      };
    }

    // Check for recent identical search in cache
    const cacheKey = `agents_${organizationId}_${JSON.stringify(params)}`;
    const cachedSearch = recentSearchCache.get(cacheKey);
    if (cachedSearch && Date.now() - cachedSearch.timestamp < CACHE_EXPIRY_MS) {
      console.log("[templateService] Using cached agent search result");
      // Ensure conversationCounts is always present in the result
      return {
        ...cachedSearch.result,
        conversationCounts: cachedSearch.result.conversationCounts || {},
      };
    }

    // If no cache hit, fetch from database
    let query = supabase
      .from("agents")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("is_template", false)
      .order("created_at", { ascending: false });

    // Add search filter if provided
    if (params.search) {
      const searchTerm = params.search.toLowerCase();
      query = query.or(
        `title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
      );
    }

    const { data, error } = await query;

    // Handle conversation counts if requested
    let conversationCounts: Record<string, number> = {};
    if (params.includeConversationCounts && data && data.length > 0) {
      const agentIds = data.map((agent) => agent.id);
      const { data: conversationsData, error: conversationsError } =
        await supabase
          .from("conversations")
          .select("agent_id")
          .in("agent_id", agentIds);

      if (!conversationsError && conversationsData) {
        // Initialize counts object with zeros for all agent IDs
        conversationCounts = agentIds.reduce(
          (counts: Record<string, number>, id) => {
            counts[id] = 0;
            return counts;
          },
          {}
        );

        // Count conversations for each agent
        conversationsData.forEach((item) => {
          if (conversationCounts[item.agent_id] !== undefined) {
            conversationCounts[item.agent_id]++;
          }
        });
      }
    }

    const result = {
      data,
      conversationCounts,
      error,
    };

    // Cache the result
    if (!error) {
      // Store in recent search cache
      recentSearchCache.set(cacheKey, {
        timestamp: Date.now(),
        result,
      });

      // If this is a basic fetch, update the agent cache
      if (isBasicFetch && data) {
        agentCache = {
          timestamp: Date.now(),
          data: data as Tables<"agents">[],
        };
      }

      // Clean up old cache entries (keep the cache size reasonable)
      if (recentSearchCache.size > 20) {
        const now = Date.now();
        for (const [key, value] of recentSearchCache.entries()) {
          if (now - value.timestamp > CACHE_EXPIRY_MS) {
            recentSearchCache.delete(key);
          }
        }
      }
    }

    if (error) {
      console.error("Error fetching agents:", error);
    }

    return result;
  } catch (error: unknown) {
    console.error("Error fetching agents:", error);
    return { error, conversationCounts: {} };
  }
};

// Clear all caches - useful when agents might have been updated
export const clearAllCaches = () => {
  templateAgentCache = null;
  agentCache = null;
  recentSearchCache.clear();
  console.log("[templateService] All caches cleared");
};

// Function to delete an agent using the agent-service edge function
export const deleteAgent = async (agentId: string, organizationId: string) => {
  try {
    const { functionsUrl, anonKey } = getSupabaseUrls();

    if (!functionsUrl) {
      throw new Error("VITE_SUPABASE_URL environment variable is not set");
    }

    console.log(
      `[templateService] Deleting agent: ${agentId} for organization: ${organizationId}`
    );

    const response = await fetch(`${functionsUrl}/agent-service`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        id: agentId,
        organization_id: organizationId,
      }),
    });

    const result = await response.json();

    if (result.error) {
      console.error("Error deleting agent (edge function):", result.error);
      return { error: result.error };
    }

    // Clear caches since an agent was deleted
    clearAllCaches();

    return { success: true };
  } catch (error: unknown) {
    console.error("Error deleting agent (edge function):", error);
    return { error };
  }
};
