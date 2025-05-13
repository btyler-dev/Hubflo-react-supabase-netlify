import { useState, useEffect } from "react";
import { ChatMessage, AgentChatUser } from "@/components/agent/chat/types";
import { chatPersistenceService } from "@/services/chatPersistenceService";

export const usePublicConversation = (
  agent: any,
  agentChatUser: AgentChatUser | null
) => {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(
    null
  );
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [messagesOffset, setMessagesOffset] = useState(0);

  // Load conversation messages
  const loadMessages = async (convId: string, offset = 0, limit = 50) => {
    const { messages, hasMore, error } =
      await chatPersistenceService.fetchMessages(convId, limit, offset);

    if (error) {
      console.error("Error loading messages:", error);
      return false;
    }

    if (messages && messages.length > 0) {
      console.log(
        `Found ${messages.length} messages for existing conversation`
      );

      if (offset === 0) {
        // First load - replace messages
        setChatMessages(messages);
      } else {
        // Additional load - prepend older messages
        setChatMessages((prevMessages) => [...messages, ...prevMessages]);
      }

      setHasMoreMessages(hasMore);

      // Find the last agent message to get OpenAI message ID
      const lastAgentMsg = [...messages]
        .reverse()
        .find((msg) => msg.type === "agent");

      if (lastAgentMsg && "openaiMessageId" in lastAgentMsg) {
        setPreviousResponseId(lastAgentMsg.openaiMessageId as string);
      }

      return true;
    }

    return false;
  };

  // Load more messages (for pagination)
  const loadMoreMessages = async () => {
    if (!conversationId) return;

    const newOffset = messagesOffset + 50;
    const success = await loadMessages(conversationId, newOffset);

    if (success) {
      setMessagesOffset(newOffset);
    }
  };

  useEffect(() => {
    // Skip if already initialized or if we don't have an agent
    if (isInitialized || !agent) return;

    const initializePublicConversation = async () => {
      try {
        console.log("Initializing public conversation for agent:", agent.id);
        const storedConversationId =
          chatPersistenceService.getStoredConversationId(agent.public_id);

        if (storedConversationId) {
          console.log("Found stored conversation ID:", storedConversationId);
          setConversationId(storedConversationId);

          const success = await loadMessages(storedConversationId);

          if (!success) {
            console.log(
              "No messages found for stored conversation, removing from localStorage"
            );
            chatPersistenceService.clearConversationData(agent.public_id);
            setConversationId(null);
          }
        }

        setIsInitialized(true);
      } catch (error) {
        console.error("Error initializing public conversation:", error);
        setIsInitialized(true);
      }
    };

    initializePublicConversation();
  }, [agent, isInitialized]);

  console.log("usePublicConversation state:", {
    conversationId,
    messageCount: chatMessages.length,
    isInitialized,
    hasAgentChatUser: !!agentChatUser,
    hasMoreMessages,
  });

  return {
    conversationId,
    setConversationId,
    chatMessages,
    setChatMessages,
    previousResponseId,
    setPreviousResponseId,
    hasMoreMessages,
    loadMoreMessages,
  };
};
