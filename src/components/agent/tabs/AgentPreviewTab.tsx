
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

  // Automatically send "Hello" message when a user is authenticated and chat is initiated
  useEffect(() => {
    const sendInitialGreeting = async () => {
      // Only send the greeting if:
      // 1. We have user info from authentication
      // 2. We have a valid agentChatUser
      // 3. This is the first interaction
      // 4. There are no existing messages
      if (userInfo && agentChatUser && isFirstInteraction && chatMessages.length === 0 && conversationId) {
        console.log("Sending initial Hello greeting...");
        await handleSendMessage("Hello");
      }
    };

    sendInitialGreeting();
  }, [userInfo, agentChatUser, isFirstInteraction, chatMessages.length, conversationId]);

  // Debug to help diagnose issues
  useEffect(() => {
    console.log("AgentPreviewTab state:", {
      isFirstInteraction,
      userInfo,
      agentChatUser,
      brandColor: actualBrandColor
    });
  }, [isFirstInteraction, userInfo, agentChatUser, actualBrandColor]);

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
