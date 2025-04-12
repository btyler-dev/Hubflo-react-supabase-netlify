import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AgentChatUser, ChatMessage } from "@/components/agent/chat/types";
import { User } from "@supabase/supabase-js";
import { Database } from "@/integrations/supabase/types"; // Import generated DB types

// Define the expected shape of the fetched data
type ConversationWithMessages = Database['public']['Tables']['conversations']['Row'] & {
  messages: Database['public']['Tables']['messages']['Row'][] | null;
};

// Function to fetch conversation and initial messages
const fetchConversationAndMessages = async (
  agentId: string | undefined,
  userId: string | undefined,
  agentChatUserId: string | undefined,
  isPublic: boolean
): Promise<ConversationWithMessages | null> => { // Add return type
  if (!agentId) return null;

  console.log(`[RQ] Fetching conversation for agent: ${agentId}, userId: ${userId}, agentChatUserId: ${agentChatUserId}, isPublic: ${isPublic}`);
  
  // Start building the query explicitly typed
  let query = supabase
    .from('conversations')
    .select('*, messages (*)')
    .eq('agent_id', agentId)
    .order('created_at', { foreignTable: 'messages', ascending: true })
    .limit(50, { foreignTable: 'messages' });

  // Apply filters based on public or authenticated
  if (isPublic) {
    if (agentChatUserId) {
      query = query.eq('agent_chat_user_id', agentChatUserId);
    } else {
      console.log("[RQ] Public chat without agentChatUserId - cannot fetch specific conversation yet.");
      return null; 
    }
  } else {
    if (!userId) {
        console.log("[RQ] Authenticated chat without userId - cannot fetch conversation.");
        return null;
    }
    query = query.eq('user_id', userId);
  }

  // Get the most recent matching conversation
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle(); // Use maybeSingle to handle 0 or 1 result gracefully

  if (error) {
    console.error("[RQ] Error fetching conversation:", error);
    throw new Error(error.message);
  }

  console.log("[RQ] Conversation fetch complete. Data:", data);
  return data as ConversationWithMessages | null;
};

// React Query hook
export function useFetchConversation(
  agent: any, 
  user: User | null, // Use User type from supabase-js
  agentChatUser: AgentChatUser | null,
  isPublic: boolean
) {
  const agentId = agent?.id;
  const userId = user?.id;
  const agentChatUserId = agentChatUser?.id;

  const queryKey = ['conversation', agentId, isPublic ? `public_${agentChatUserId ?? 'new'}` : `user_${userId ?? 'none'}`];

  const { data, isLoading, error, refetch } = useQuery<ConversationWithMessages | null, Error, {
    conversationId: string | null;
    initialMessages: ChatMessage[];
    previousResponseId: string | null;
  }>({ // Add generic types for better type safety
    queryKey: queryKey,
    queryFn: () => fetchConversationAndMessages(agentId, userId, agentChatUserId, isPublic),
    // Ensure enabled logic correctly handles null/undefined IDs
    enabled: !!agentId && (isPublic ? true : !!userId), // Fetch for public always if agentId exists, or if userId exists for private
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    select: (conversationData) => {
      // Use optional chaining and provide defaults
      const messages = conversationData?.messages ?? [];
      // Ensure messages are sorted (belt and braces)
      const sortedMessages = [...messages].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      return {
        conversationId: conversationData?.id ?? null,
        initialMessages: sortedMessages.map((msg): ChatMessage => ({
          type: msg.role === 'user' ? 'user' : 'agent', // Map role to type
          content: msg.content,
          timestamp: msg.created_at,
        })),
        // Safely access previous_response_id
        previousResponseId: conversationData?.previous_response_id ?? null,
      };
    },
  });

  return {
    // Provide default values from the select function
    conversationId: data?.conversationId ?? null,
    initialMessages: data?.initialMessages ?? [],
    previousResponseId: data?.previousResponseId ?? null,
    isLoading,
    error,
    refetchConversation: refetch,
  };
} 