import { useState, useEffect } from "react";
import { Tables } from "@/types/database.types";
import { supabase } from "@/integrations/supabase/client";
import { ChatMessage, ConversationState } from "@/components/agent/chat/types";
import { chatPersistenceService } from "@/services/chatPersistenceService";

// Define a type for messages from database
interface DbMessage {
  id: string;
  sender_type: "ai" | "user" | "agent_chat_user";
  content: string;
  created_at: string;
  metadata?: { responseId?: string; is_system_message?: boolean } | null;
  openai_message_id?: string | null;
}

// Conversation type with proper message array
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

interface UseFetchConversationResult {
  conversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
  conversationId: string | null;
  initialMessages: ChatMessage[];
  previousResponseId: string | null;
}

const useFetchConversation = (
  conversationId: string | null,
  agentId?: string
): UseFetchConversationResult => {
  console.log(
    `[FETCH CONVERSATION] Hook initialized with conversationId=${conversationId}, agentId=${agentId}`
  );
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(
    null
  );

  const fetchConversation = async (id: string) => {
    console.log(`[FETCH CONVERSATION] Fetching conversation with ID: ${id}`);
    setIsLoading(true);
    setError(null);

    try {
      const { data: conversationData, error: fetchError } = await supabase
        .from("conversations")
        .select(
          "*, messages(id, sender_type, content, created_at, metadata, openai_message_id), agent:agent_id(*)"
        )
        .eq("id", id)
        .order("created_at", { referencedTable: "messages", ascending: true })
        .single();

      if (fetchError) {
        console.error(
          `[FETCH CONVERSATION] Error fetching conversation:`,
          fetchError
        );
        setError(fetchError.message);
        setIsLoading(false);
        return null;
      }

      if (!conversationData) {
        console.error(
          `[FETCH CONVERSATION] Conversation not found for ID: ${id}`
        );
        setError("Conversation not found");
        setIsLoading(false);
        return null;
      }

      console.log(`[FETCH CONVERSATION] Conversation data retrieved:`, {
        id: conversationData.id,
        agent_id: conversationData.agent_id,
        messageCount: conversationData.messages?.length || 0,
      });

      // Extract the response ID from the last assistant message if available
      let responseId = null;
      const messages: ChatMessage[] = [];

      if (
        conversationData.messages &&
        Array.isArray(conversationData.messages)
      ) {
        console.log(
          `[FETCH CONVERSATION] Processing ${conversationData.messages.length} messages`
        );
        // Convert database messages to ChatMessage format
        conversationData.messages.forEach((msg) => {
          if (
            msg &&
            "sender_type" in msg &&
            "content" in msg &&
            typeof msg.content === "string"
          ) {
            // Use type assertion to handle the message object
            const typedMessage = msg as unknown as DbMessage;

            // Map the sender_type to UI message type
            let messageType: "user" | "agent" | "system" = "agent";

            if (
              typedMessage.sender_type === "user" ||
              typedMessage.sender_type === "agent_chat_user"
            ) {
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
          (m) => m && "sender_type" in m && m.sender_type === "ai"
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

        // After processing messages
        console.log(
          `[FETCH CONVERSATION] Processed ${messages.length} messages for UI`
        );
      } else {
        console.log(
          `[FETCH CONVERSATION] No messages found in the conversation data`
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
        `[FETCH CONVERSATION] Setting ${messages.length} initial messages and previousResponseId: ${responseId}`
      );
      setIsLoading(false);
      return enrichedConversation;
    } catch (error) {
      console.error("[FETCH CONVERSATION] Error fetching conversation:", error);
      setError("Failed to load conversation");
      setIsLoading(false);
      return null;
    }
  };

  useEffect(() => {
    // If a conversationId is directly provided, use it
    if (conversationId) {
      console.log(
        `[FETCH CONVERSATION] Using provided conversationId: ${conversationId}`
      );
      fetchConversation(conversationId);
    }
    // Otherwise, if we have an agentId, check if there's a stored conversation in localStorage
    else if (agentId) {
      console.log(
        `[FETCH CONVERSATION] No conversationId provided, checking localStorage for agent ID: ${agentId}`
      );

      // First get the agent data to access its public_id
      const getAgentPublicId = async () => {
        try {
          console.log(
            `[FETCH CONVERSATION] Fetching agent data for ID: ${agentId}`
          );
          const { data: agentData, error: agentError } = await supabase
            .from("agents")
            .select("public_id")
            .eq("id", agentId)
            .single();

          if (agentError || !agentData) {
            console.error(
              `[FETCH CONVERSATION] Error fetching agent data:`,
              agentError
            );
            return;
          }

          if (!agentData.public_id) {
            console.log(`[FETCH CONVERSATION] Agent doesn't have a public_id`);
            return;
          }

          console.log(
            `[FETCH CONVERSATION] Found agent public_id: ${agentData.public_id}`
          );

          // Now we can check for a stored conversation
          const storedId = chatPersistenceService.getStoredConversationId(
            agentData.public_id
          );
          if (storedId) {
            console.log(
              `[FETCH CONVERSATION] Found stored conversation ID in localStorage: ${storedId}`
            );
            fetchConversation(storedId);
          } else {
            console.log(
              `[FETCH CONVERSATION] No stored conversation ID found for agent ${agentData.public_id}`
            );
          }
        } catch (error) {
          console.error(
            `[FETCH CONVERSATION] Error in getAgentPublicId:`,
            error
          );
        }
      };

      getAgentPublicId();
    } else {
      console.log(`[FETCH CONVERSATION] No conversationId or agentId provided`);
    }
  }, [conversationId, agentId]);

  return {
    conversation,
    isLoading,
    error,
    conversationId: conversation?.id || null, // Return the actual fetched conversation ID
    initialMessages,
    previousResponseId,
  };
};

export default useFetchConversation;
