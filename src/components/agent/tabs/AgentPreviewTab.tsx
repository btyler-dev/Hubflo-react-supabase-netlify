
import React from "react";
import { ChatProvider } from "@/contexts/ChatContext";
import { useChatContext } from "@/contexts/ChatContext";
import { ChatHeader } from "@/components/agent/chat/ChatHeader";
import { ChatContainer } from "@/components/agent/chat/ChatContainer";
import { ThankYouScreen } from "@/components/agent/chat/ThankYouScreen";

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

// Inner component using the context
const AgentPreviewContent = ({
  hideHeader = false,
  isMobile = false
}) => {
  const { 
    agent, 
    organization, 
    isPublic, 
    conversationState, 
    handleResetConversation, 
    brandColor,
    textColor
  } = useChatContext();
  
  // Default thank you message
  const defaultThankYouMessage = "This conversation has been completed. Start a new conversation if you need further assistance.";
  
  // Get thank you message from agent or use default
  const thankYouMessage = agent?.thank_you_message || defaultThankYouMessage;

  // Check if the conversation is completed
  const isConversationCompleted = conversationState === 'completed';

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-white" style={{ 
      "--primary": brandColor,
      "--primary-foreground": (brandColor === "#ffffff" || brandColor === "#fff") 
        ? "#000000" 
        : "#ffffff"
    } as React.CSSProperties}>
      {!hideHeader && (
        <div className="sticky top-0 z-10">
          <ChatHeader 
            agent={agent} 
            brandColor={brandColor}
            isPublic={isPublic}
            organization={organization}
          />
        </div>
      )}

      {isConversationCompleted ? (
        <ThankYouScreen 
          message={thankYouMessage}
          brandColor={brandColor}
          textColor={textColor}
          onStartNew={handleResetConversation}
        />
      ) : (
        <ChatContainer isMobile={isMobile} />
      )}
    </div>
  );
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
  
  return (
    <ChatProvider
      agent={agent}
      organization={organization}
      isPublic={isPublic}
      onError={onError}
      brandColor={brandColor}
      textColor={textColor}
      userInfo={userInfo}
    >
      <div className="h-full">
        <AgentPreviewContent 
          hideHeader={hideHeader} 
          isMobile={isMobile} 
        />
      </div>
    </ChatProvider>
  );
};

export default AgentPreviewTab;
