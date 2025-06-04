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

interface UseFetchSpecificInternalConversationResult {
  conversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
  conversationId: string | null;
  initialMessages: ChatMessage[];
  previousResponseId: string | null;
}

export const useFetchSpecificInternalConversation = (
  conversationId: string | null,
  agentId?: string,
): UseFetchSpecificInternalConversationResult => {
  const { user } = useAuth();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(
    null,
  );

  const fetchSpecificInternalConversation = async () => {
    if (!user?.id || !agentId || !conversationId) {
      setIsLoading(false);
      return;
    }

    try {
      console.log(
        `[FETCH SPECIFIC INTERNAL] Fetching conversation ID: ${conversationId}`,
      );

      // Fetch the specific conversation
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
          .eq("id", conversationId)
          .eq("agent_id", agentId)
          .eq("user_id", user.id)
          .is("agent_chat_user_id", null) // Ensure it's an internal conversation
          .order("created_at", { referencedTable: "messages", ascending: true })
          .single();

      if (conversationError) {
        throw conversationError;
      }

      if (!conversationData) {
        console.log(`[FETCH SPECIFIC INTERNAL] Conversation not found`);
        setError("Conversation not found");
        setIsLoading(false);
        return;
      }

      console.log(`[FETCH SPECIFIC INTERNAL] Found conversation:`, {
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
          `[FETCH SPECIFIC INTERNAL] Processing ${conversationData.messages.length} messages`,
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
          `[FETCH SPECIFIC INTERNAL] Processed ${messages.length} messages for UI`,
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
        `[FETCH SPECIFIC INTERNAL] Setting ${messages.length} initial messages and previousResponseId: ${responseId}`,
      );
    } catch (error) {
      console.error(
        "[FETCH SPECIFIC INTERNAL] Error fetching conversation:",
        error,
      );
      setError("Failed to load conversation");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (conversationId && agentId && user?.id) {
      fetchSpecificInternalConversation();
    } else {
      setConversation(null);
      setInitialMessages([]);
      setPreviousResponseId(null);
      setError(null);
      setIsLoading(false);
    }
  }, [conversationId, user?.id, agentId]);

  return {
    conversation,
    isLoading,
    error,
    conversationId: conversation?.id || null,
    initialMessages,
    previousResponseId,
  };
};
