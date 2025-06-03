import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { ChatMessage, ConversationState } from "@/components/agent/chat/types";
import { Tables } from "@/types/database.types";
import { useAuth } from "@/contexts/AuthContext";

interface DbMessage {
  id: string;
  sender_type: "ai" | "user" | "agent_chat_user";
  content: string;
  created_at: string;
  metadata?: { responseId?: string; is_system_message?: boolean } | null;
  openai_message_id?: string | null;
}

interface Conversation {
  id: string;
  agent_id: string;
  created_at: string;
  updated_at: string;
  state: ConversationState;
  summary: string | null;
  user_id: string | null;
  agent_chat_user_id: string | null;
  messages: Array<{
    id: string;
    sender_type: "ai" | "user" | "agent_chat_user";
    content: string;
    created_at: string;
    metadata?: { responseId?: string; is_system_message?: boolean } | null;
    openai_message_id?: string | null;
  }>;
  agent: Tables<"agents">;
  responseId?: string | null;
}

interface UseFetchInternalConversationResult {
  conversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
  conversationId: string | null;
  initialMessages: ChatMessage[];
  previousResponseId: string | null;
}

const useFetchInternalConversation = (
  agentId?: string,
): UseFetchInternalConversationResult => {
  const { user } = useAuth();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(
    null,
  );

  const fetchInternalConversation = async () => {
    if (!user?.id || !agentId) {
      setIsLoading(false);
      return;
    }

    try {
      console.log(
        `[FETCH INTERNAL] Looking for conversation with user_id: ${user.id}, agent_id: ${agentId}`,
      );

      // Look for the most recent internal conversation for this user and agent
      const { data: conversationData, error: conversationError } =
        await supabase
          .from("conversations")
          .select(
            `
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
        `,
          )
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
        console.log(`[FETCH INTERNAL] No internal conversation found`);
        setIsLoading(false);
        return;
      }

      console.log(`[FETCH INTERNAL] Found internal conversation:`, {
        id: conversationData.id,
        agent_id: conversationData.agent_id,
        user_id: conversationData.user_id,
        messageCount: conversationData.messages?.length || 0,
      });

      // Process messages
      const messages: ChatMessage[] = [];
      let responseId = null;

      if (
        conversationData.messages &&
        Array.isArray(conversationData.messages)
      ) {
        console.log(
          `[FETCH INTERNAL] Processing ${conversationData.messages.length} messages`,
        );

        conversationData.messages.forEach((msg) => {
          if (
            msg &&
            "sender_type" in msg &&
            "content" in msg &&
            typeof msg.content === "string"
          ) {
            const typedMessage = msg as unknown as DbMessage;

            // Map the sender_type to UI message type
            let messageType: "user" | "agent" | "system" = "agent";

            if (typedMessage.sender_type === "user") {
              messageType = "user";
            } else if (typedMessage.sender_type === "ai") {
              // Check if it's a system message
              if (
                typedMessage.metadata &&
                typeof typedMessage.metadata === "object" &&
                typedMessage.metadata.is_system_message
              ) {
                messageType = "system";
              } else {
                messageType = "agent";
              }
            }

            messages.push({
              type: messageType,
              content: typedMessage.content,
              timestamp: typedMessage.created_at || new Date().toISOString(),
            });
          }
        });

        // Find last assistant message to get responseId
        const assistantMessages = conversationData.messages.filter(
          (m) => m && "sender_type" in m && m.sender_type === "ai",
        );

        if (assistantMessages.length > 0) {
          const lastAssistantMessage = assistantMessages[
            assistantMessages.length - 1
          ] as unknown as DbMessage;

          if (
            lastAssistantMessage.metadata &&
            typeof lastAssistantMessage.metadata === "object" &&
            "responseId" in lastAssistantMessage.metadata
          ) {
            responseId = lastAssistantMessage.metadata.responseId;
          }
        }

        console.log(
          `[FETCH INTERNAL] Processed ${messages.length} messages for UI`,
        );
      }

      // Ensure state is of type ConversationState
      const state: ConversationState =
        conversationData.state === "completed" ? "completed" : "open";

      // Add responseId to the conversation data
      const enrichedConversation = {
        ...conversationData,
        state,
        responseId,
      } as unknown as Conversation;

      setConversation(enrichedConversation);
      setInitialMessages(messages);
      setPreviousResponseId(responseId);
      console.log(
        `[FETCH INTERNAL] Setting ${messages.length} initial messages and previousResponseId: ${responseId}`,
      );
    } catch (error) {
      console.error(
        "[FETCH INTERNAL] Error fetching internal conversation:",
        error,
      );
      setError("Failed to load conversation");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (agentId && user?.id) {
      fetchInternalConversation();
    } else {
      setIsLoading(false);
    }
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
