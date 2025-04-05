
import { useState, useEffect } from "react";
import { useConversationInitialization } from "@/hooks/chat/useConversationInitialization";
import { useMessageHandling } from "@/hooks/chat/useMessageHandling";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { ChatHeader } from "@/components/agent/chat/ChatHeader";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { Button } from "@/components/ui/button";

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

  // Display welcome message when chat is initialized
  const [hasDisplayedWelcome, setHasDisplayedWelcome] = useState(false);
  
  useEffect(() => {
    // Only show welcome message if:
    // 1. We haven't displayed it yet
    // 2. We have user info (for public chats) or it's not a public chat
    // 3. Chat is empty
    // 4. Agent has a welcome message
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
  useEffect(() => {
    console.log("AgentPreviewTab state:", {
      isFirstInteraction,
      userInfo,
      agentChatUser,
      conversationId,
      brandColor: actualBrandColor,
      messageCount: chatMessages.length,
      hasDisplayedWelcome,
      agentWelcomeMessage: agent?.welcome_message
    });
  }, [isFirstInteraction, userInfo, agentChatUser, conversationId, actualBrandColor, chatMessages.length, hasDisplayedWelcome, agent]);

  // Display conversation starters
  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-white" style={{ 
      "--primary": actualBrandColor,
      "--primary-foreground": (actualBrandColor === "#ffffff" || actualBrandColor === "#fff") 
        ? "#000000" 
        : "#ffffff"
    } as React.CSSProperties}>
      {!hideHeader && (
        <div className="sticky top-0 z-10">
          <ChatHeader 
            agent={agent} 
            brandColor={actualBrandColor}
            isPublic={isPublic}
            organization={organization}
          />
        </div>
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

      {/* Conversation starters */}
      {showConversationStarters && (
        <div className="flex flex-wrap gap-2 p-3 justify-center">
          {agent.conversation_starters.map((starter: string, index: number) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => handleSendMessage(starter)}
              className="text-sm border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              style={{
                borderColor: `${actualBrandColor}50`,
                color: actualBrandColor
              }}
            >
              {starter}
            </Button>
          ))}
        </div>
      )}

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
