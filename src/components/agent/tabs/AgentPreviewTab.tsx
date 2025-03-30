
import React, { useState, useEffect } from 'react';
import { ChatMessages } from '@/components/agent/chat/ChatMessages';
import { ChatInput } from '@/components/agent/chat/ChatInput';
import { ChatHeader } from '@/components/agent/chat/ChatHeader';
import { ResetButton } from '@/components/agent/chat/ResetButton';
import { useLocalStorageCleanup } from '@/hooks/chat/useLocalStorageCleanup';
import { useConversationInitialization } from '@/hooks/chat/useConversationInitialization';
import { useMessageHandling } from '@/hooks/chat/useMessageHandling';
import { useConversationReset } from '@/hooks/chat/useConversationReset';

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
  onError = (message: string) => console.error(message),
  brandColor = '#060520',
  textColor = '#ffffff',
  hideHeader = false,
  isMobile = false,
  userInfo = null
}: AgentPreviewTabProps) => {
  const [message, setMessage] = useState('');
  
  // Log component mount and props
  useEffect(() => {
    console.log("[AgentPreviewTab] Component mounted with props:", {
      agentId: agent?.id,
      agentPublicId: agent?.public_id,
      isPublic,
      hasUserInfo: !!userInfo
    });
  }, [agent, isPublic, userInfo]);
  
  // Run localStorage cleanup to fix potential issues
  useLocalStorageCleanup(agent?.public_id, () => {
    console.log("[AgentPreviewTab] Local storage cleanup completed");
  });

  // Initialize the conversation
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
  } = useConversationInitialization(agent, organization, isPublic, userInfo, onError);

  // Handle message sending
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

  // Handle conversation reset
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

  const handleMessageChange = (value: string) => {
    setMessage(value);
  };

  const handleSubmit = (messageText: string) => {
    console.log("[AgentPreviewTab] Message submitted:", messageText);
    setMessage('');
    handleSendMessage(messageText);
  };
  
  // Log important states in each render
  console.log("[AgentPreviewTab] Render state:", {
    isPublic,
    conversationId,
    messageCount: chatMessages.length,
    isFirstInteraction,
    isLoading,
    agentId: agent?.id,
    publicId: agent?.public_id
  });

  return (
    <div className="flex flex-col h-full">
      {!hideHeader && (
        <ChatHeader
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          isPublic={isPublic}
        />
      )}

      <ChatMessages
        chatMessages={chatMessages}
        isLoading={isLoading}
        agent={agent}
        organization={organization}
        brandColor={brandColor}
        textColor={textColor}
        isPublic={isPublic}
        isMobile={isMobile}
        onSendMessage={handleSubmit}
      />

      <div className="m-2 md:m-4 flex items-center">
        <ChatInput
          value={message}
          onChange={handleMessageChange}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          brandColor={brandColor}
          isDisabled={false}
          isPublic={isPublic}
          isMobile={isMobile}
          onReset={handleResetConversation}
          canReset={canResetConversation}
        />
        <ResetButton
          onReset={handleResetConversation}
          canReset={canResetConversation}
          isLoading={isLoading}
          brandColor={brandColor}
          isPublic={isPublic}
        />
      </div>
    </div>
  );
};

export default AgentPreviewTab;
