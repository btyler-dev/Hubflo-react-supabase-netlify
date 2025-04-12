
import React, { createContext, useContext, ReactNode, useState } from "react";
import { ChatMessage, AgentChatUser, ConversationState } from "@/components/agent/chat/types";
import { useConversationInitialization } from "@/hooks/chat/useConversationInitialization";
import { useMessageHandling } from "@/hooks/chat/useMessageHandling";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { useConversationAutoClose } from "@/hooks/chat/useConversationAutoClose";
import { useConversationClosing } from "@/hooks/chat/useConversationClosing";

type ChatContextType = {
  agent: any;
  organization?: any;
  isPublic: boolean;
  chatMessages: ChatMessage[];
  isLoading: boolean;
  conversationId: string | null;
  conversationState: ConversationState;
  agentChatUser: AgentChatUser | null;
  previousResponseId: string | null;
  isFirstInteraction: boolean;
  canResetConversation: boolean;
  handleSendMessage: (messageText: string) => void;
  handleResetConversation: () => void;
  handleCloseConversation: () => void;
  brandColor: string;
  textColor: string;
  debugMode: boolean;
  setChatMessages: (messages: ChatMessage[]) => void;
  setConversationId: (id: string | null) => void;
  setConversationState: (state: ConversationState) => void;
  setIsFirstInteraction: (value: boolean) => void;
};

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChatContext = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChatContext must be used within a ChatProvider");
  }
  return context;
};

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
  // Use either the organization's brand color, the provided brandColor, or default
  const effectiveBrandColor = organization?.brand_color || brandColor || "#060520";

  const {
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId,
    agentChatUser,
    setAgentChatUser,
    isFirstInteraction,
    setIsFirstInteraction
  } = useConversationInitialization(
    agent, 
    organization, 
    isPublic,
    userInfo,
    onError
  );

  const { 
    isLoading, 
    handleSendMessage, 
    conversationState, 
    setConversationState 
  } = useMessageHandling(
    agent,
    organization,
    isPublic,
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId,
    agentChatUser,
    setAgentChatUser,
    setIsFirstInteraction,
    onError
  );

  const { 
    canResetConversation, 
    handleResetConversation 
  } = useConversationReset(
    agent,
    isPublic,
    isLoading,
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

  const [hasDisplayedWelcome, setHasDisplayedWelcome] = useState(false);
  
  React.useEffect(() => {
    if (
      !hasDisplayedWelcome && 
      ((isPublic && userInfo && agentChatUser) || !isPublic) && 
      chatMessages.length === 0 && 
      agent?.welcome_message && 
      !isLoading
    ) {
      console.log("Displaying welcome message:", agent.welcome_message);
      
      setHasDisplayedWelcome(true);
      
      setChatMessages([{
        type: 'agent',
        content: agent.welcome_message,
        timestamp: new Date().toISOString()
      }]);
    }
  }, [agent, chatMessages.length, isLoading, hasDisplayedWelcome, isPublic, userInfo, agentChatUser, setChatMessages]);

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

  // Determine if debug mode should be enabled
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
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
};
