import React from "react";
import { ChatProvider } from "@/contexts/ChatContext";
import { useChatContext } from "@/hooks/useChatContext";
import { ChatHeader } from "@/components/agent/chat/ChatHeader";
import { ChatContainer } from "@/components/agent/chat/ChatContainer";
import { ThankYouScreen } from "@/components/agent/chat/ThankYouScreen";
import { useIsMobile } from "@/hooks/use-mobile";
import { DesktopChatLayout } from "@/components/agent/chat/DesktopChatLayout";
import EdgeFunctionDebugView from "@/components/agent/debug/EdgeFunctionDebugView";
import { Database } from "@/integrations/supabase/types";

type Agent = Database['public']['Tables']['agents']['Row'];

type AgentPreviewTabProps = {
  agent: Agent;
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
    handleReopenConversation,
    brandColor,
    textColor,
    agentChatUser,
    debugMode
  } = useChatContext();

  // Default thank you message
  const defaultThankYouMessage = "This conversation has been completed. Start a new conversation if you need further assistance.";

  // Get thank you message from agent or use default
  const thankYouMessage = agent?.thank_you_message || defaultThankYouMessage;

  // Check if the conversation is completed
  const isConversationCompleted = conversationState === 'completed';

  // Determine if we should use the desktop layout based on isMobile flag
  const shouldUseDesktopLayout = !isMobile && isPublic;

  if (shouldUseDesktopLayout) {
    return (
      <>
        <DesktopChatLayout
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          userInfo={agentChatUser}
          isConversationCompleted={isConversationCompleted}
          thankYouMessage={thankYouMessage}
          onStartNew={handleResetConversation}
          onResumeConversation={handleReopenConversation}
          hideHeader={hideHeader}
        />
        {debugMode && <EdgeFunctionDebugView agentId={agent.id} show={debugMode} />}
      </>
    );
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-white" style={{
      "--primary": brandColor,
      "--primary-foreground": (brandColor === "#ffffff" || brandColor === "#fff")
        ? "#000000"
        : "#ffffff"
    } as React.CSSProperties}>
      {/* Only show header if not hidden */}
      {!hideHeader && (
        <div className="flex-shrink-0">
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
          onResumeConversation={handleReopenConversation}
        />
      ) : (
        <ChatContainer isMobile={isMobile} />
      )}

      {debugMode && <EdgeFunctionDebugView agentId={agent.id} show={debugMode} />}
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
  const actualIsMobile = isMobile || useIsMobile();

  // Enable debug mode for development
  React.useEffect(() => {
    if (import.meta.env.DEV) {
      console.log("Agent Preview Tab mounted for agent:", agent?.id);
      console.log("To enable debug mode, run localStorage.setItem('debug', 'true') in browser console");
    }
  }, [agent]);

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
      <div className="h-full w-full">
        <AgentPreviewContent
          hideHeader={hideHeader}
          isMobile={actualIsMobile}
        />
      </div>
    </ChatProvider>
  );
};

export default AgentPreviewTab;
