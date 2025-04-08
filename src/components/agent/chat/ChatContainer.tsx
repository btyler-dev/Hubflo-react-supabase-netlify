
import React from "react";
import { useChatContext } from "@/contexts/ChatContext";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { ConversationStarters } from "@/components/agent/chat/ConversationStarters";

interface ChatContainerProps {
  isMobile?: boolean;
}

export const ChatContainer: React.FC<ChatContainerProps> = ({ isMobile = false }) => {
  const {
    agent,
    organization,
    isPublic,
    chatMessages,
    isLoading,
    canResetConversation,
    handleSendMessage,
    handleResetConversation,
    handleCloseConversation,
    brandColor,
    textColor
  } = useChatContext();
  
  // Display conversation starters
  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;
  
  const containerStyles = isMobile ? "h-[calc(100vh-56px)]" : "h-full";
  
  return (
    <div className={`flex flex-col ${containerStyles} overflow-hidden`}>
      <div className="flex-1 overflow-y-auto">
        <ChatMessages 
          chatMessages={chatMessages} 
          isLoading={isLoading} 
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          textColor={textColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onSendMessage={handleSendMessage}
          onCloseConversation={handleCloseConversation}
        />
      </div>

      {showConversationStarters && (
        <ConversationStarters 
          starters={agent.conversation_starters} 
          onStarterClick={handleSendMessage}
          brandColor={brandColor}
        />
      )}

      <div className={`border-t ${isMobile ? "p-2" : ""}`}>
        <ChatInput
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          brandColor={brandColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onReset={handleResetConversation}
          canReset={canResetConversation}
          isDisabled={false}
          placeholder="Type your message..."
        />
      </div>

      {chatMessages.length > 1 && !isPublic && (
        <ResetButton
          onReset={handleResetConversation}
          isLoading={isLoading}
          canReset={canResetConversation}
          brandColor={brandColor}
        />
      )}
    </div>
  );
};
