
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

  // Check for saved user info in localStorage
  useEffect(() => {
    if (isPublic && agent?.public_id && !agentChatUserData) {
      const savedUserData = localStorage.getItem(`agent_chat_user_${agent.public_id}`);
      if (savedUserData) {
        try {
          const parsedUserData = JSON.parse(savedUserData);
          console.log("Found saved user data:", parsedUserData);
        } catch (error) {
          console.error("Error parsing saved user data:", error);
        }
      }
    }
  }, [isPublic, agent, agentChatUserData]);

  // Use an effect to update state based on the loaded conversations
  // This prevents render loops by separating state updates from render
  useEffect(() => {
    // Only update messages and conversation details from loaded conversations
    // and only if we don't already have a conversation ID (prevents overwriting on refresh)
    if (isPublic && publicConversation.chatMessages.length > 0) {
      if (!conversationId) {
        setConversationId(publicConversation.conversationId);
        setPreviousResponseId(publicConversation.previousResponseId);
        setChatMessages(publicConversation.chatMessages);
        if (publicConversation.chatMessages.length > 1) {
          setIsFirstInteraction(false);  // Set to false if we're restoring a conversation with messages
        }
      }
    } else if (!isPublic && authenticatedConversation.chatMessages.length > 0) {
      if (!conversationId) {
        setConversationId(authenticatedConversation.conversationId);
        setPreviousResponseId(authenticatedConversation.previousResponseId);
        setChatMessages(authenticatedConversation.chatMessages);
        if (authenticatedConversation.chatMessages.length > 1) {
          setIsFirstInteraction(false);  // Set to false if we're restoring a conversation with messages
        }
      }
    }
  }, [
    isPublic, 
    publicConversation.chatMessages.length, 
    authenticatedConversation.chatMessages.length,
    publicConversation.conversationId,
    authenticatedConversation.conversationId,
    conversationId
  ]);

  console.log("useConversationInitialization state:", { 
    isFirstInteraction, 
    chatMessages: chatMessages.length, 
    conversationId, 
    agentChatUser: agentChatUser?.id 
  });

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
