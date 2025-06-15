import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

interface ConversationResponse {
  id: string;
  agent_id: string;
  agent_name: string;
  last_message: string;
  last_message_at: string;
  user_name: string;
  user_email: string;
  user_phone?: string | null;
  agent_chat_user_id: string | null;
  form_field_values: Record<string, string>;
  state: "open" | "completed";
  message_count: number;
  created_at: string;
  updated_at: string;
  summary: string | null;
  user_id: string | null;
  status: string | null;
  intent: string | null;
  priority: string | null;
  is_anonymous?: boolean;
  first_user_message?: string;
}

interface RequestBody {
  userId: string;
  agentId?: string; // Optional agent ID to filter conversations
  filterAnonymous?: boolean; // Option to filter out anonymous users
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase credentials");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const requestData: RequestBody = await req.json();
    const userId = requestData.userId;
    const agentId = requestData.agentId; // Get optional agent ID filter
    const filterAnonymous = requestData.filterAnonymous === true; // Get optional filter option

    if (!userId) {
      return new Response(JSON.stringify({ error: "User ID is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 1: Get user's organization id from profile
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", userId)
      .single();

    if (profileError || !profileData?.organization_id) {
      console.error("Error fetching user profile:", profileError);
      return new Response(
        JSON.stringify({ error: "Could not find organization for user" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const organizationId = profileData.organization_id;

    // Step 2: Get all agents belonging to the organization
    const { data: agentsData, error: agentsError } = await supabase
      .from("agents")
      .select("id, agent_name, title")
      .eq("organization_id", organizationId);

    if (agentsError || !agentsData) {
      console.error("Error fetching agents:", agentsError);
      return new Response(
        JSON.stringify({ error: "Could not fetch agents for organization" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (agentsData.length === 0) {
      console.log("No agents found for organization:", organizationId);
      // Return empty conversations array instead of error - having 0 agents is normal
      return new Response(
        JSON.stringify([]),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get agent IDs - if agentId is provided, only include that one
    let agentIds = agentsData.map((agent) => agent.id);
    if (agentId) {
      // Check if the requested agent belongs to this organization
      if (!agentIds.includes(agentId)) {
        return new Response(
          JSON.stringify({
            error: "Agent does not belong to user's organization",
          }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      // Filter to only include the requested agent
      agentIds = [agentId];
    }

    // Step 3: Fetch conversations for all specified agents
    const query = supabase
      .from("conversations")
      .select(
        `
        id,
        agent_id,
        updated_at,
        created_at,
        agent_chat_user_id,
        state,
        summary,
        user_id,
        status,
        intent,
        priority
      `
      )
      .order("created_at", { ascending: false })
      .in("agent_id", agentIds);

    // If we're filtering by a single agent, get more results since they're relevant
    const { data: conversationsData, error } = await (agentId
      ? query.limit(50) // Get more for a specific agent
      : query.limit(20)); // Get fewer when showing all agents

    if (error || !conversationsData) {
      console.error("Error fetching conversations:", error);
      return new Response(
        JSON.stringify({ error: "Failed to fetch conversations" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Create a map of agents for easy lookup
    const agentMap = agentsData.reduce((map, agent) => {
      map[agent.id] = {
        agent_name: agent.agent_name || agent.title || "Unknown Agent",
      };
      return map;
    }, {} as Record<string, { agent_name: string }>);

    // Process all conversations to get message counts in one batch
    const messageCountMap: Record<string, number> = {};
    const conversationIds = conversationsData.map((conv) => conv.id);

    // Process in batches to avoid query limits
    const BATCH_SIZE = 50;
    for (let i = 0; i < conversationIds.length; i += BATCH_SIZE) {
      const batchIds = conversationIds.slice(i, i + BATCH_SIZE);
      const { data: messageData } = await supabase
        .from("messages")
        .select("conversation_id, id")
        .in("conversation_id", batchIds);

      if (messageData) {
        // Group by conversation_id and count
        messageData.forEach((msg) => {
          if (!messageCountMap[msg.conversation_id]) {
            messageCountMap[msg.conversation_id] = 0;
          }
          messageCountMap[msg.conversation_id]++;
        });
      }
    }

    // Process all conversations
    let processedConversations: ConversationResponse[] = await Promise.all(
      conversationsData.map(async (conv) => {
        try {
          // Get user info
          let userName = "Anonymous User";
          let userEmail = "No email provided";
          let userPhone: string | null = null;
          let isAnonymous = true; // Default to anonymous

          if (conv.agent_chat_user_id) {
            const { data: userData } = await supabase
              .from("agent_chat_users")
              .select("name, email, is_anonymous, phone")
              .eq("id", conv.agent_chat_user_id)
              .single();

            if (userData) {
              isAnonymous = userData.is_anonymous === true;
              userName =
                userData.name ||
                (isAnonymous ? "Anonymous User" : "Guest");
              userEmail = userData.email || "No email provided";
              userPhone = userData.phone; // Simple direct assignment like contactService
            }
          }

          // Get message count and last message
          const messageCount = messageCountMap[conv.id] || 0;
          let lastMessage = "No messages yet";
          let lastMessageAt = conv.updated_at;
          let firstUserMessage = "";

          if (messageCount > 0) {
            // Get the last message for display in the conversation list
            const { data: lastMessageData } = await supabase
              .from("messages")
              .select("id, content, created_at")
              .eq("conversation_id", conv.id)
              .order("created_at", { ascending: false })
              .limit(1);

            if (lastMessageData && lastMessageData.length > 0) {
              lastMessage = lastMessageData[0].content || "No message content";
              lastMessageAt = lastMessageData[0].created_at;

              // Clean up message content
              if (lastMessage.length > 100) {
                lastMessage = lastMessage.substring(0, 100) + "...";
              }
              // Remove HTML tags
              lastMessage = lastMessage.replace(/<[^>]*>?/gm, "");
            } else {
              lastMessage = `${messageCount} messages in conversation`;
            }

            // Get the first user message
            const { data: firstUserMessageData } = await supabase
              .from("messages")
              .select("content, role")
              .eq("conversation_id", conv.id)
              .eq("role", "user")
              .order("created_at", { ascending: true })
              .limit(1);

            if (firstUserMessageData && firstUserMessageData.length > 0) {
              firstUserMessage = firstUserMessageData[0].content || "";
              // Clean up message content
              if (firstUserMessage.length > 100) {
                firstUserMessage = firstUserMessage.substring(0, 100) + "...";
              }
              // Remove HTML tags
              firstUserMessage = firstUserMessage.replace(/<[^>]*>?/gm, "");
            }
          }

          // You could fetch form field values here if needed
          const formFieldValues: Record<string, string> = {};

          return {
            id: conv.id,
            agent_id: conv.agent_id,
            agent_name: agentMap[conv.agent_id]?.agent_name || "Unknown Agent",
            last_message: lastMessage,
            last_message_at: lastMessageAt,
            user_name: userName,
            user_email: userEmail,
            user_phone: userPhone,
            agent_chat_user_id: conv.agent_chat_user_id,
            form_field_values: formFieldValues,
            state: conv.state as "open" | "completed",
            message_count: messageCount,
            created_at: conv.created_at,
            updated_at: conv.updated_at,
            summary: conv.summary,
            user_id: conv.user_id,
            status: conv.status,
            intent: conv.intent,
            priority: conv.priority,
            is_anonymous: isAnonymous,
            first_user_message: firstUserMessage,
          };
        } catch (err) {
          console.error(`Error processing conversation ${conv.id}:`, err);
          return {
            id: conv.id,
            agent_id: conv.agent_id,
            agent_name: agentMap[conv.agent_id]?.agent_name || "Unknown Agent",
            last_message: "Error loading message",
            last_message_at: conv.updated_at,
            user_name: "Unknown User",
            user_email: "No email provided",
            user_phone: null,
            agent_chat_user_id: conv.agent_chat_user_id,
            form_field_values: {},
            state: conv.state as "open" | "completed",
            message_count: 0,
            created_at: conv.created_at,
            updated_at: conv.updated_at,
            summary: conv.summary,
            user_id: conv.user_id,
            status: conv.status,
            intent: conv.intent,
            priority: conv.priority,
            is_anonymous: true,
            first_user_message: "",
          };
        }
      })
    );

    // Filter out anonymous users if requested
    if (filterAnonymous) {
      processedConversations = processedConversations.filter(conv => !conv.is_anonymous);
    }

    return new Response(JSON.stringify(processedConversations), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Server error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
