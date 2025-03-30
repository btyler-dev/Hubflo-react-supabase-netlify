
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ChatMessage, AgentChatUser } from '@/components/agent/chat/types';
import { useAgentChatUser } from './useAgentChatUser';
import { usePublicConversation } from './usePublicConversation';
import { useAuthenticatedConversation } from './useAuthenticatedConversation';

export const useConversationInitialization = (
  agent: any,
  organization?: any,
  isPublic = false,
  agentChatUserData?: { name?: string; email?: string } | null,
  onError?: (message: string) => void
) => {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const { user } = useAuth();

  // Initialize or find agent chat user
  const { agentChatUser, setAgentChatUser } = useAgentChatUser(
    isPublic,
    agentChatUserData
  );

  // Handle public conversation initialization
  const publicConversation = usePublicConversation(agent, agentChatUser);
  
  // Handle authenticated conversation initialization
  const authenticatedConversation = useAuthenticatedConversation(
    agent, 
    user?.id,
    onError
  );

  // Combine the results based on whether this is a public conversation
  if (isPublic && publicConversation.chatMessages.length > 0) {
    return {
      chatMessages: publicConversation.chatMessages,
      setChatMessages: publicConversation.setChatMessages,
      conversationId: publicConversation.conversationId,
      setConversationId: publicConversation.setConversationId,
      previousResponseId: publicConversation.previousResponseId,
      setPreviousResponseId: publicConversation.setPreviousResponseId,
      agentChatUser,
      setAgentChatUser
    };
  } else if (!isPublic && authenticatedConversation.chatMessages.length > 0) {
    return {
      chatMessages: authenticatedConversation.chatMessages,
      setChatMessages: authenticatedConversation.setChatMessages,
      conversationId: authenticatedConversation.conversationId,
      setConversationId: authenticatedConversation.setConversationId,
      previousResponseId: authenticatedConversation.previousResponseId,
      setPreviousResponseId: authenticatedConversation.setPreviousResponseId,
      agentChatUser: null,
      setAgentChatUser: () => {}
    };
  }

  // Default return if no messages have been initialized yet
  return {
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId,
    agentChatUser,
    setAgentChatUser
  };
};
