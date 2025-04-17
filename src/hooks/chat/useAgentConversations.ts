import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

export type ConversationSummary = {
  id: string;
  created_at: string;
  updated_at: string;
  state: string;
  summary: string | null;
  user_id: string | null;
  agent_chat_user_id: string | null;
  message_count?: number;
};

export function useAgentConversations(agentId: string | undefined) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [count, setCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!agentId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // First get the count for the badge
        const { count: conversationCount, error: countError } = await supabase
          .from("conversations")
          .select("*", { count: "exact", head: true })
          .eq("agent_id", agentId);

        if (countError) throw countError;
        setCount(conversationCount || 0);

        // Then get conversation list if needed
        const { data, error: listError } = await supabase
          .from("conversations")
          .select(
            `
            id, 
            created_at, 
            updated_at,
            state,
            summary,
            user_id,
            agent_chat_user_id
          `
          )
          .eq("agent_id", agentId)
          .order("updated_at", { ascending: false })
          .limit(20);

        if (listError) throw listError;

        // Get message counts for each conversation
        const conversationsWithCounts = await Promise.all(
          (data || []).map(async (conv) => {
            try {
              const { count, error: msgCountError } = await supabase
                .from("messages")
                .select("*", { count: "exact", head: true })
                .eq("conversation_id", conv.id);

              return {
                ...conv,
                message_count: msgCountError ? 0 : count || 0,
              };
            } catch (err) {
              console.error(
                `Error getting message count for conversation ${conv.id}:`,
                err
              );
              return { ...conv, message_count: 0 };
            }
          })
        );

        setConversations(conversationsWithCounts || []);
      } catch (err: any) {
        console.error("Error fetching agent conversations:", err);
        setError(err.message || "Failed to load conversations");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [agentId]);

  return { conversations, count, isLoading, error };
}
