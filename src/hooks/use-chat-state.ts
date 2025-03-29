
import { useState } from 'react';
import { useConversationInitialization } from './chat/useConversationInitialization';
import { useMessageHandling } from './chat/useMessageHandling';
import { useConversationReset } from './chat/useConversationReset';
import { ChatState } from '@/components/agent/chat/types';

export const useChatState = (
  agent: any, 
  organization?: any, 
  isPublic = false, 
  onError?: (message: string) => void
): ChatState => {
  const [message, setMessage] = useState("");
  
  const {
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId
  } = useConversationInitialization(agent, organization, isPublic, onError);
  
  const {
    isLoading,
    handleSendMessage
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

  return {
    message,
    setMessage,
    chatMessages,
    isLoading,
    conversationId,
    canResetConversation,
    handleSendMessage,
    handleResetConversation
  };
};
