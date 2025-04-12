import React, { ReactNode, useState, useEffect } from "react";
import { ChatMessage, AgentChatUser, ConversationState } from "@/components/agent/chat/types";
import { useMessageHandling } from "@/hooks/chat/useMessageHandling";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { useConversationAutoClose } from "@/hooks/chat/useConversationAutoClose";
import { useConversationClosing } from "@/hooks/chat/useConversationClosing";
import { ChatContext as ImportedChatContext, ChatContextType } from '@/hooks/useChatContext';
import { useFetchConversation } from "@/hooks/chat/useFetchConversation";
import { useAgentChatUser } from "@/hooks/chat/useAgentChatUser";
import { useAuth } from "@/contexts/AuthContext";

// Define the props for the provider
interface ChatProviderProps {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  textColor?: string;
  userInfo?: { name?: string; email?: string } | null;
  children: ReactNode;
}

// Export only the ChatProvider component
export const ChatProvider = ({
  agent,
  organization,
  isPublic = false,
  onError,
  brandColor = "#060520",
  textColor = "#ffffff",
  userInfo = null,
  children,
}: ChatProviderProps) => {
  const { user } = useAuth();
  const { agentChatUser, setAgentChatUser } = useAgentChatUser(isPublic, userInfo);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const [isFirstInteraction, setIsFirstInteraction] = useState(true);
  const [hasDisplayedWelcome, setHasDisplayedWelcome] = useState(false);

  const { 
    conversationId: initialConversationId, 
    initialMessages, 
    previousResponseId: initialPrevResponseId, 
    isLoading: isFetchLoading,
    error: fetchError 
  } = useFetchConversation(agent, user, agentChatUser, isPublic);

  useEffect(() => {
    if (initialConversationId) setConversationId(initialConversationId);
    if (initialMessages.length > 0) setChatMessages(initialMessages);
    if (initialPrevResponseId) setPreviousResponseId(initialPrevResponseId);
    if (initialMessages.length > 0) setIsFirstInteraction(false);
  }, [initialConversationId, initialMessages, initialPrevResponseId]);

  useEffect(() => {
    if (fetchError && onError) {
      onError("Failed to load conversation: " + fetchError.message);
    }
  }, [fetchError, onError]);

  const { 
    isLoading: isSendLoading, 
    handleSendMessage, 
    conversationState, 
    setConversationState 
  } = useMessageHandling(
    agent, organization, isPublic, chatMessages, setChatMessages,
    conversationId, setConversationId, previousResponseId, setPreviousResponseId,
    agentChatUser, setAgentChatUser, setIsFirstInteraction, onError
  );

  const { 
    canResetConversation, 
    handleResetConversation 
  } = useConversationReset(
    agent,
    isPublic,
    isFetchLoading,
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    setPreviousResponseId
  );
  
  useConversationAutoClose(conversationId, conversationState === 'open');
  
  const { handleCloseConversation } = useConversationClosing(
    conversationId,
    setChatMessages,
    setConversationState,
    agent.id,
    onError
  );

  const isLoading = isFetchLoading || isSendLoading;

  useEffect(() => {
    if (
      !hasDisplayedWelcome &&
      !isFetchLoading &&
      chatMessages.length === 0 &&
      agent?.welcome_message &&
      ((isPublic && agentChatUser) || !isPublic)
    ) {
      console.log("Displaying welcome message:", agent.welcome_message);
      setHasDisplayedWelcome(true);
      setChatMessages([{
        type: 'agent',
        content: agent.welcome_message,
        timestamp: new Date().toISOString()
      }]);
      setIsFirstInteraction(false);
    }
  }, [
    hasDisplayedWelcome, isFetchLoading, chatMessages.length, agent, 
    isPublic, agentChatUser, setChatMessages, setIsFirstInteraction
  ]);

  React.useEffect(() => {
    console.log("ChatContext state:", {
      isFirstInteraction,
      userInfo: userInfo ? 'provided' : 'not provided',
      agentChatUser: agentChatUser ? agentChatUser.id : 'not set',
      conversationId,
      messageCount: chatMessages.length,
      hasDisplayedWelcome,
      agentWelcomeMessage: agent?.welcome_message ? 'set' : 'not set',
      conversationState
    });
  }, [isFirstInteraction, userInfo, agentChatUser, conversationId, chatMessages.length, hasDisplayedWelcome, agent, conversationState]);

  const debugMode = import.meta.env.DEV && localStorage.getItem('debug') === 'true';
  
  if (debugMode) {
    console.log("[DEBUG] ChatProvider rendering with state:", {
      agentId: agent?.id,
      orgId: organization?.id,
      isPublic,
      conversationId,
      messageCount: chatMessages.length,
      conversationState
    });
  }

  const effectiveBrandColor = organization?.brand_color || brandColor || "#060520";

  const contextValue: ChatContextType = {
    agent,
    organization,
    isPublic,
    agentChatUser,
    chatMessages,
    setChatMessages,
    isLoading,
    handleSendMessage,
    conversationId,
    setConversationId,
    conversationState,
    setConversationState,
    handleResetConversation,
    handleCloseConversation,
    isFirstInteraction,
    setIsFirstInteraction,
    previousResponseId,
    canResetConversation,
    brandColor: effectiveBrandColor,
    textColor,
    debugMode
  };

  return (
    <ImportedChatContext.Provider value={contextValue}>
      {children}
    </ImportedChatContext.Provider>
  );
};
