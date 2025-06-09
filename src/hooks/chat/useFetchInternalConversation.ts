import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import {
  ConversationHookResult,
  ConversationData,
  processConversationMessages,
  createEnrichedConversation,
} from "@/utils/conversationUtils";

const useFetchInternalConversation = (
  agentId?: string,
): ConversationHookResult => {
  const { user } = useAuth();
  const [conversation, setConversation] = useState<ConversationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<any[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);

  const fetchInternalConversation = async () => {
    if (!user?.id || !agentId) {
      setIsLoading(false);
      return;
    }

    try {
      // Look for the most recent internal conversation for this user and agent
      const { data: conversationData, error: conversationError } = await supabase
        .from("conversations")
        .select(`
          *,
          messages (
            id,
            sender_type,
            content,
            created_at,
            metadata,
            openai_message_id
          ),
          agent:agents (*)
        `)
        .eq("agent_id", agentId)
        .eq("user_id", user.id)
        .is("agent_chat_user_id", null) // Ensure it's an internal conversation
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (conversationError && conversationError.code !== "PGRST116") {
        throw conversationError;
      }

      if (!conversationData) {
        setIsLoading(false);
        return;
      }

      // Process messages using shared utility
      const { messages, previousResponseId: responseId } = processConversationMessages(
        conversationData.messages
      );

      // Create enriched conversation using shared utility
      const enrichedConversation = createEnrichedConversation(conversationData, responseId);

      setConversation(enrichedConversation);
      setInitialMessages(messages);
      setPreviousResponseId(responseId);
    } catch (error) {
      console.error("Error fetching internal conversation:", error);
      setError(error instanceof Error ? error.message : "Failed to load conversation");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInternalConversation();
  }, [user?.id, agentId]);

  return {
    conversation,
    isLoading,
    error,
    conversationId: conversation?.id || null,
    initialMessages,
    previousResponseId,
  };
};

export default useFetchInternalConversation;
