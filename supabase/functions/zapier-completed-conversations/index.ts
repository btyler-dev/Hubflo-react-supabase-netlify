import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.23.0";
import { errorResponse } from "../_shared/errorResponse.ts";

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Content-Type": "application/json",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Missing required environment variables for Supabase");
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }

  // Only handle GET requests for polling
  if (req.method !== "GET") {
    return errorResponse({
      fileName: "zapier-completed-conversations/index.ts",
      functionName: "handler",
      status: 405,
      details: "Method not allowed. Use GET for polling.",
    });
  }

  try {
    // Parse query parameters
    const url = new URL(req.url);
    const since = url.searchParams.get("since");
    const limit = parseInt(url.searchParams.get("limit") || "50");

    // Validate limit parameter
    if (limit > 100) {
      return errorResponse({
        fileName: "zapier-completed-conversations/index.ts",
        functionName: "handler",
        status: 400,
        details: "Limit cannot exceed 100",
      });
    }

    // Get API key from Authorization header or query parameter (for Zapier compatibility)
    let apiKey = "";

    // Try Authorization header first
    const authHeader = req.headers.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      apiKey = authHeader.replace("Bearer ", "");
    } else {
      // Fallback to query parameter for Zapier compatibility
      apiKey = url.searchParams.get("api_key") || "";
    }

    if (!apiKey) {
      return errorResponse({
        fileName: "zapier-completed-conversations/index.ts",
        functionName: "handler",
        status: 401,
        details:
          "Missing API key. Provide via Authorization header (Bearer token) or api_key query parameter",
      });
    }

    // Create a Supabase client with service role key (for admin access)
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Validate the API key and get the organization ID
    const { data: organizationId, error: apiKeyError } = await supabase.rpc(
      "validate_api_key",
      { api_key: apiKey },
    );

    if (apiKeyError || !organizationId) {
      console.error("API key validation failed:", apiKeyError);
      return errorResponse({
        fileName: "zapier-completed-conversations/index.ts",
        functionName: "handler",
        status: 401,
        details: "Invalid API key",
      });
    }

    console.log(`API key validated for organization: ${organizationId}`);

    // First, get all agents belonging to this organization (secure filtering)
    const { data: agentsData, error: agentsError } = await supabase
      .from("agents")
      .select("id, agent_name, title, organization_id")
      .eq("organization_id", organizationId);

    if (agentsError || !agentsData) {
      console.error("Error fetching agents for organization:", agentsError);
      return errorResponse({
        fileName: "zapier-completed-conversations/index.ts",
        functionName: "handler",
        status: 500,
        details: "Could not fetch agents for organization",
      });
    }

    if (agentsData.length === 0) {
      console.log("No agents found for organization:", organizationId);
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: corsHeaders,
      });
    }

    // Get agent IDs for secure filtering
    const agentIds = agentsData.map((agent) => agent.id);

    // Get completed conversations for this organization only (using secure agent ID filtering)
    // Only external conversations with summaries
    let conversationsQuery = supabase
      .from("conversations")
      .select(
        `
        *,
        agent:agents!inner (
          *,
          organization:organizations!inner (
            id,
            name,
            website
          )
        ),
        agent_chat_user:agent_chat_users!inner (
          name,
          email,
          phone,
          pre_session_fields
        )
      `,
      )
      .eq("state", "completed") // Only completed conversations
      .in("agent_id", agentIds) // Organization filtering via agent IDs (SECURE)
      .not("summary", "is", null) // Must have a summary
      .neq("summary", "") // Summary cannot be empty
      .order("updated_at", { ascending: false });

    // Add date filtering if 'since' parameter is provided
    if (since) {
      conversationsQuery = conversationsQuery.gte("updated_at", since);
    }

    // Apply limit parameter
    conversationsQuery = conversationsQuery.limit(limit);

    const { data: conversations, error: conversationsError } =
      await conversationsQuery;

    if (conversationsError) {
      console.error("Error fetching conversations:", conversationsError);
      return errorResponse({
        fileName: "zapier-completed-conversations/index.ts",
        functionName: "handler",
        status: 500,
        details: "Error fetching conversations",
      });
    }

    if (!conversations || conversations.length === 0) {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: corsHeaders,
      });
    }

    // Process each conversation to build the complete payload
    const processedConversations = await Promise.all(
      conversations.map(async (conversation) => {
        try {
          // Fetch form field values for this conversation
          const { data: formFieldValues, error: formFieldError } =
            await supabase
              .from("conversation_field_values")
              .select(
                `
              value,
              field:form_fields (
                id,
                title,
                field_type
              )
            `,
              )
              .eq("conversation_id", conversation.id);

          if (formFieldError) {
            console.error("Error fetching form field values:", formFieldError);
          }

          // Fetch discovered values for this conversation
          const { data: discoveredValues, error: discoveredError } =
            await supabase
              .from("conversation_discovered_values")
              .select("key_name, value")
              .eq("conversation_id", conversation.id);

          if (discoveredError) {
            console.error("Error fetching discovered values:", discoveredError);
          }

          // Resolve pre-session field IDs to their titles if we have pre-session fields
          const resolvedPreSessionFields = {};
          if (conversation.agent_chat_user?.pre_session_fields) {
            const preSessionData = conversation.agent_chat_user
              .pre_session_fields as Record<string, any>;

            // Get the field IDs that need to be resolved
            const fieldIds = Object.keys(preSessionData).filter(
              (key) => key !== "_timestamp",
            );

            if (fieldIds.length > 0) {
              // Fetch the form field titles for these IDs
              const { data: formFields, error: formFieldsError } =
                await supabase
                  .from("form_fields")
                  .select("id, title")
                  .in("id", fieldIds);

              if (!formFieldsError && formFields) {
                // Create a mapping of field ID to title
                const fieldIdToTitle = formFields.reduce((acc, field) => {
                  acc[field.id] = field.title;
                  return acc;
                }, {});

                // Build the resolved pre-session fields object using titles as keys
                Object.entries(preSessionData).forEach(([fieldId, value]) => {
                  if (
                    fieldId !== "_timestamp" &&
                    value !== null &&
                    value !== undefined &&
                    value !== ""
                  ) {
                    const title =
                      fieldIdToTitle[fieldId] ||
                      fieldId
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (l) => l.toUpperCase());
                    resolvedPreSessionFields[title] = value;
                  }
                });
              } else {
                console.error(
                  "Error fetching form field titles:",
                  formFieldsError,
                );
                // Fallback: use the original approach with field ID formatting
                Object.entries(preSessionData).forEach(([key, value]) => {
                  if (
                    key !== "_timestamp" &&
                    value !== null &&
                    value !== undefined &&
                    value !== ""
                  ) {
                    resolvedPreSessionFields[
                      key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (l) => l.toUpperCase())
                    ] = value;
                  }
                });
              }
            }
          }

          // Fetch message count for this conversation
          const { count: messageCount, error: messageCountError } =
            await supabase
              .from("messages")
              .select("*", { count: "exact", head: true })
              .eq("conversation_id", conversation.id);

          if (messageCountError) {
            console.error("Error fetching message count:", messageCountError);
          }

          // Organize form fields and discovered values into a structured format
          const formattedFieldValues = formFieldValues
            ? formFieldValues.reduce((acc, item) => {
                if (item.field) {
                  acc[item.field.id] = {
                    title: item.field.title,
                    value: item.value,
                    type: item.field.field_type,
                  };
                }
                return acc;
              }, {})
            : {};

          const formattedDiscoveredValues = discoveredValues
            ? discoveredValues.reduce((acc, item) => {
                acc[item.key_name] = {
                  title: item.key_name,
                  value: item.value,
                  type: "discovered",
                };
                return acc;
              }, {})
            : {};

          // Create flattened form fields for Zapier (human-readable field names as keys)
          const flattenedFormFields = {};
          if (formFieldValues) {
            formFieldValues.forEach((item) => {
              if (item.field && item.field.title && item.value) {
                const fieldTitle = item.field.title;
                let counter = 1;
                let finalTitle = fieldTitle;

                // Handle duplicate field titles by adding numbers
                while (flattenedFormFields.hasOwnProperty(finalTitle)) {
                  counter++;
                  finalTitle = `${fieldTitle} (${counter})`;
                }

                flattenedFormFields[finalTitle] = item.value;
              }
            });
          }

          // Create flattened pre-session fields for Zapier
          const flattenedPreSessionFields = {};
          Object.entries(resolvedPreSessionFields).forEach(([title, value]) => {
            if (value) {
              let counter = 1;
              let finalTitle = title;

              // Handle duplicate titles by adding numbers
              while (flattenedPreSessionFields.hasOwnProperty(finalTitle)) {
                counter++;
                finalTitle = `${title} (${counter})`;
              }

              flattenedPreSessionFields[finalTitle] = value;
            }
          });

          // Create flattened discovered values for Zapier
          const flattenedDiscoveredValues = {};
          if (discoveredValues) {
            discoveredValues.forEach((item) => {
              if (item.key_name && item.value) {
                // Convert snake_case to Title Case for discovered values
                const title = item.key_name
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase());
                let counter = 1;
                let finalTitle = title;

                // Handle duplicate titles by adding numbers
                while (flattenedDiscoveredValues.hasOwnProperty(finalTitle)) {
                  counter++;
                  finalTitle = `${title} (${counter})`;
                }

                flattenedDiscoveredValues[finalTitle] = item.value;
              }
            });
          }

          // Build the webhook-compatible payload with flattened structure for Zapier
          return {
            // Required by Zapier - ID at top level
            id: conversation.id,

            // Event metadata
            event: "chat.completed",

            // Conversation data (flattened to top level)
            conversation_id: conversation.id, // Keep this for clarity
            summary: conversation.summary || null,
            completed_at: conversation.updated_at,
            created_at: conversation.created_at,
            message_count: messageCount || 0,
            priority: conversation.priority || null,
            sentiment: conversation.sentiment || null,
            intent: conversation.intent || null,
            next_step: conversation.next_step || null,
            status: conversation.status || null,
            user_type: conversation.user_type || null,
            estimated_time_saved: conversation.estimated_time_saved || null,
            tags: conversation.tags || [],

            // Agent data (flattened with prefixes)
            agent_id: conversation.agent.id,
            agent_name:
              conversation.agent.agent_name ||
              conversation.agent.title ||
              "Unknown Agent",
            agent_internal_title: conversation.agent.title || null,

            // Client data (flattened with prefixes)
            client_name: conversation.agent_chat_user?.name || "Anonymous",
            client_email: conversation.agent_chat_user?.email || "Not provided",
            client_phone: conversation.agent_chat_user?.phone || null,
            client_pre_session_fields: resolvedPreSessionFields,

            // Organization data (flattened with prefixes)
            organization_id: conversation.agent.organization?.id || null,
            organization_name:
              conversation.agent.organization?.name || "Unknown Organization",

            // Form fields and discovered values (kept as objects for structured data)
            form_fields: formattedFieldValues,
            discovered_values: formattedDiscoveredValues,

            // FLATTENED FIELDS FOR ZAPIER - Human-readable field names as direct properties
            ...flattenedFormFields,
            ...flattenedPreSessionFields,
            ...flattenedDiscoveredValues,
          };
        } catch (error) {
          console.error(
            `Error processing conversation ${conversation.id}:`,
            error,
          );
          // Return a minimal payload if processing fails (flattened structure)
          return {
            // Required by Zapier - ID at top level
            id: conversation.id,

            // Event metadata
            event: "chat.completed",

            // Minimal conversation data
            conversation_id: conversation.id,
            summary: conversation.summary || null,
            completed_at: conversation.updated_at,
            created_at: conversation.created_at,
            message_count: 0,
            status: conversation.status || null,
            priority: null,
            sentiment: null,
            intent: null,
            next_step: null,
            user_type: null,
            estimated_time_saved: null,
            tags: [],

            // Agent data
            agent_id: conversation.agent?.id || null,
            agent_name:
              conversation.agent?.agent_name ||
              conversation.agent?.title ||
              "Unknown Agent",
            agent_internal_title: conversation.agent?.title || null,

            // Client data
            client_name: "Anonymous",
            client_email: "Not provided",
            client_phone: null,
            client_pre_session_fields: {},

            // Organization data
            organization_id: conversation.agent?.organization?.id || null,
            organization_name:
              conversation.agent?.organization?.name || "Unknown Organization",

            // Empty structured data
            form_fields: {},
            discovered_values: {},
          };
        }
      }),
    );

    return new Response(JSON.stringify(processedConversations), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Error in zapier-completed-conversations:", error);
    return errorResponse({
      fileName: "zapier-completed-conversations/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
