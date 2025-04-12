import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Conversation } from "@/types";

interface UseFetchConversationResult {
  conversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
}

const useFetchConversation = (
  conversationId: string | null,
  agentId?: string
): UseFetchConversationResult => {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConversation = async () => {
    if (!conversationId) {
      setError("Conversation ID is required");
      return null;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const { data: conversationData, error: fetchError } = await supabase
        .from("conversations")
        .select("*, messages(id, role, content, created_at, metadata), agent:agent_id(*)")
        .eq("id", conversationId)
        .order("created_at", { referencedTable: "messages", ascending: true })
        .single();

      if (fetchError) {
        setError(fetchError.message);
        setIsLoading(false);
        return null;
      }

      if (!conversationData) {
        setError("Conversation not found");
        setIsLoading(false);
        return null;
      }

      // Extract the response ID from the last assistant message if available
      const lastAssistantMessage = conversationData.messages
        ?.filter((m) => m.role === "assistant")
        .pop();

      // Add responseId property if it's missing
      if (lastAssistantMessage?.metadata?.responseId) {
        conversationData.responseId = lastAssistantMessage.metadata.responseId;
      } else {
        conversationData.responseId = null;
      }

      setConversation(conversationData);
      setIsLoading(false);
      return conversationData;
    } catch (error) {
      console.error("Error fetching conversation:", error);
      setError("Failed to load conversation");
      setIsLoading(false);
      return null;
    }
  };

  useEffect(() => {
    if (conversationId) {
      fetchConversation();
    }
  }, [conversationId]);

  return { conversation, isLoading, error };
};

export default useFetchConversation;
