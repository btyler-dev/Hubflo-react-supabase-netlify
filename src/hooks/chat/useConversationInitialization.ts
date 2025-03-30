
import { useState, useEffect } from 'react';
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
  const [isFirstInteraction, setIsFirstInteraction] = useState(true);
  const { user } = useAuth();

  // Initialize or find agent chat user - only pass data once user has submitted form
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

  // Use an effect to update state based on the loaded conversations
  // This prevents render loops by separating state updates from render
  useEffect(() => {
    if (isPublic && publicConversation.chatMessages.length > 0) {
      setChatMessages(publicConversation.chatMessages);
      setConversationId(publicConversation.conversationId);
      setPreviousResponseId(publicConversation.previousResponseId);
      setIsFirstInteraction(false); // No longer first interaction once messages are loaded
    } else if (!isPublic && authenticatedConversation.chatMessages.length > 0) {
      setChatMessages(authenticatedConversation.chatMessages);
      setConversationId(authenticatedConversation.conversationId);
      setPreviousResponseId(authenticatedConversation.previousResponseId);
      setIsFirstInteraction(false); // No longer first interaction once messages are loaded
    }
  }, [
    isPublic, 
    publicConversation.chatMessages.length, 
    authenticatedConversation.chatMessages.length
  ]);

  // Set isFirstInteraction to false if we already have a conversation or agentChatUser with name/email
  useEffect(() => {
    if (conversationId || (agentChatUser && (agentChatUser.name || agentChatUser.email))) {
      setIsFirstInteraction(false);
    }
  }, [conversationId, agentChatUser]);

  return {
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
  };
};
