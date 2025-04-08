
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

export const ChatProvider: React.FC<ChatProviderProps> = ({
  agent,
  organization,
  isPublic = false,
  onError,
  brandColor: propBrandColor,
  textColor = "#FFFFFF",
  userInfo = null,
  children,
}) => {
  // Get the actual brand color from organization if available
  const brandColor = organization?.brand_color || propBrandColor || "#060520";
  
  // State from hooks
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
  
  // Set up auto-closing monitoring
  useConversationAutoClose(conversationId, conversationState === 'open');
  
  // Handle conversation closing logic
  const { handleCloseConversation } = useConversationClosing(
    conversationId,
    setChatMessages,
    setConversationState,
    agent.id,
    onError
  );

  // Display welcome message when chat is initialized
  const [hasDisplayedWelcome, setHasDisplayedWelcome] = useState(false);
  
  React.useEffect(() => {
    // Only show welcome message if:
    // 1. We haven't displayed it yet
    // 2. We have user info (for public chats) or it's not a public chat
    // 3. Chat is empty
    // 4. Agent has a welcome message
    // 5. Not loading
    if (
      !hasDisplayedWelcome && 
      ((isPublic && userInfo && agentChatUser) || !isPublic) && 
      chatMessages.length === 0 && 
      agent?.welcome_message && 
      !isLoading
    ) {
      console.log("Displaying welcome message:", agent.welcome_message);
      
      // Mark as displayed immediately to prevent double-display
      setHasDisplayedWelcome(true);
      
      // Add welcome message as agent message directly to chat
      setChatMessages([{
        type: 'agent',
        content: agent.welcome_message,
        timestamp: new Date().toISOString()
      }]);
    }
  }, [agent, chatMessages.length, isLoading, hasDisplayedWelcome, isPublic, userInfo, agentChatUser, setChatMessages]);

  // Debug to help diagnose issues
  React.useEffect(() => {
    console.log("ChatContext state:", {
      isFirstInteraction,
      userInfo,
      agentChatUser,
      conversationId,
      brandColor,
      messageCount: chatMessages.length,
      hasDisplayedWelcome,
      agentWelcomeMessage: agent?.welcome_message,
      conversationState
    });
  }, [isFirstInteraction, userInfo, agentChatUser, conversationId, brandColor, chatMessages.length, hasDisplayedWelcome, agent, conversationState]);

  const contextValue = {
    agent,
    organization,
    isPublic,
    chatMessages,
    isLoading,
    conversationId,
    conversationState,
    agentChatUser,
    previousResponseId,
    isFirstInteraction,
    canResetConversation,
    handleSendMessage,
    handleResetConversation,
    handleCloseConversation,
    brandColor,
    textColor
  };

  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
};
