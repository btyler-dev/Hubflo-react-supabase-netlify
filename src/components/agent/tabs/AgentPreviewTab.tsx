
import { useState, useEffect } from "react";
import { useConversationInitialization } from "@/hooks/chat/useConversationInitialization";
import { useMessageHandling } from "@/hooks/chat/useMessageHandling";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { ChatHeader } from "@/components/agent/chat/ChatHeader";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";

type AgentPreviewTabProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  textColor?: string;
  hideHeader?: boolean;
  isMobile?: boolean;
  userInfo?: { name?: string; email?: string } | null;
};

const AgentPreviewTab = ({ 
  agent, 
  organization, 
  isPublic = false, 
  onError,
  brandColor,
  textColor = "#FFFFFF",
  hideHeader = false,
  isMobile = false,
  userInfo = null
}: AgentPreviewTabProps) => {
  console.log("AgentPreviewTab rendering with userInfo:", userInfo);
  
  // Get the actual brand color from organization if available
  const actualBrandColor = (organization?.brand_color || brandColor || "#060520");
  
  // Pass through the user data that came from the authentication page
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
    userInfo, // This is the user data from the auth page
    onError
  );

  const { isLoading, handleSendMessage } = useMessageHandling(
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

  const { canResetConversation, handleResetConversation } = useConversationReset(
    agent,
    isPublic,
    isLoading,
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    setPreviousResponseId
  );

  // Automatically add welcome message without sending "Hello"
  const [hasInitiatedGreeting, setHasInitiatedGreeting] = useState(false);

  useEffect(() => {
    // Only add the welcome message if we have required conditions and haven't initiated it yet
    if (
      !hasInitiatedGreeting && 
      isPublic && 
      userInfo && 
      agent && 
      chatMessages.length === 0 && 
      !isLoading &&
      agentChatUser // Make sure we have an agent chat user
    ) {
      console.log("Starting initial greeting sequence with conditions:", {
        hasUserInfo: !!userInfo,
        hasAgentChatUser: !!agentChatUser,
        isPublic,
        hasAgent: !!agent,
        messagesCount: chatMessages.length,
        isLoading
      });
      
      // Mark as initiated immediately to prevent double-sending
      setHasInitiatedGreeting(true);
      
      // Instead of sending "Hello", directly add the welcome message to the chat
      if (agent.welcome_message) {
        // Add welcome message directly as an agent message
        const welcomeMessage = {
          type: 'agent' as const,
          content: agent.welcome_message,
          timestamp: new Date().toISOString()
        };
        
        // Add the welcome message to the chat
        setChatMessages([welcomeMessage]);
        
        // Sync the welcome message to the database if we have a conversation
        if (conversationId) {
          // This ensures the welcome message is added to the database
          handleResetConversation();
        }
      }
    }
  }, [
    userInfo, 
    isPublic, 
    agent, 
    chatMessages.length, 
    isLoading, 
    hasInitiatedGreeting, 
    agentChatUser, 
    conversationId, 
    setChatMessages, 
    handleResetConversation
  ]);

  // Debug to help diagnose issues
  useEffect(() => {
    console.log("AgentPreviewTab state:", {
      isFirstInteraction,
      userInfo,
      agentChatUser,
      conversationId,
      brandColor: actualBrandColor,
      messageCount: chatMessages.length,
      hasInitiatedGreeting,
      agentWelcomeMessage: agent?.welcome_message
    });
  }, [isFirstInteraction, userInfo, agentChatUser, conversationId, actualBrandColor, chatMessages.length, hasInitiatedGreeting, agent]);

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ 
      "--primary": actualBrandColor,
      "--primary-foreground": (actualBrandColor === "#ffffff" || actualBrandColor === "#fff") 
        ? "#000000" 
        : "#ffffff"
    } as React.CSSProperties}>
      {!hideHeader && (
        <ChatHeader 
          agent={agent} 
          brandColor={actualBrandColor}
          isPublic={isPublic}
          organization={organization}
        />
      )}

      <div className="flex-1 overflow-y-auto">
        <ChatMessages 
          chatMessages={chatMessages} 
          isLoading={isLoading} 
          agent={agent}
          organization={organization}
          brandColor={actualBrandColor}
          textColor={textColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onSendMessage={handleSendMessage}
        />
      </div>

      <div className="p-4 border-t flex items-center gap-2">
        <ChatInput
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          brandColor={actualBrandColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onReset={handleResetConversation}
          canReset={canResetConversation}
          isDisabled={false}
        />
      </div>

      {chatMessages.length > 1 && !isPublic && (
        <ResetButton
          onReset={handleResetConversation}
          isLoading={isLoading}
          canReset={canResetConversation}
          brandColor={actualBrandColor}
        />
      )}
    </div>
  );
};

export default AgentPreviewTab;
