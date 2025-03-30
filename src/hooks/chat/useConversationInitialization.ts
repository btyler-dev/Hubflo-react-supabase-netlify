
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
  const [hasInitializedData, setHasInitializedData] = useState(false);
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
        console.log("[useConversationInitialization] Found saved user data in localStorage");
      }
    }
  }, [isPublic, agent, agentChatUserData]);

  // Use an effect to update state based on the loaded conversations
  useEffect(() => {
    if (hasInitializedData) {
      console.log("[useConversationInitialization] Data already initialized, skipping");
      return;
    }
    
    const updateFromLoadedConversation = () => {
      if (isPublic && publicConversation.chatMessages.length > 0) {
        console.log("[useConversationInitialization] Initializing from public conversation with", 
          publicConversation.chatMessages.length, "messages");
        
        setConversationId(publicConversation.conversationId);
        setPreviousResponseId(publicConversation.previousResponseId);
        setChatMessages(publicConversation.chatMessages);
        
        // Only set first interaction to false if we have more than just the welcome message
        if (publicConversation.chatMessages.length > 1) {
          setIsFirstInteraction(false);
        }
        
        setHasInitializedData(true);
        console.log("[useConversationInitialization] Successfully initialized from public conversation");
      } else if (!isPublic && authenticatedConversation.chatMessages.length > 0) {
        console.log("[useConversationInitialization] Initializing from authenticated conversation with", 
          authenticatedConversation.chatMessages.length, "messages");
        
        setConversationId(authenticatedConversation.conversationId);
        setPreviousResponseId(authenticatedConversation.previousResponseId);
        setChatMessages(authenticatedConversation.chatMessages);
        
        if (authenticatedConversation.chatMessages.length > 1) {
          setIsFirstInteraction(false);
        }
        
        setHasInitializedData(true);
        console.log("[useConversationInitialization] Successfully initialized from authenticated conversation");
      } else if (isPublic && publicConversation.conversationId) {
        // We have a conversation ID but no messages yet
        console.log("[useConversationInitialization] Only have conversationId but no messages:", 
          publicConversation.conversationId);
        setConversationId(publicConversation.conversationId);
        setHasInitializedData(true);
      }
    };
    
    if ((isPublic && publicConversation.conversationId) || 
        (!isPublic && authenticatedConversation.conversationId)) {
      updateFromLoadedConversation();
    }
  }, [
    isPublic, 
    publicConversation.chatMessages,
    publicConversation.conversationId,
    publicConversation.previousResponseId,
    authenticatedConversation.chatMessages,
    authenticatedConversation.conversationId,
    authenticatedConversation.previousResponseId,
    hasInitializedData
  ]);

  // Synchronize conversation ID when it changes in the source
  useEffect(() => {
    if (isPublic && publicConversation.conversationId && 
        publicConversation.conversationId !== conversationId) {
      console.log("[useConversationInitialization] Syncing conversationId from public conversation");
      setConversationId(publicConversation.conversationId);
    } else if (!isPublic && authenticatedConversation.conversationId && 
               authenticatedConversation.conversationId !== conversationId) {
      console.log("[useConversationInitialization] Syncing conversationId from authenticated conversation");
      setConversationId(authenticatedConversation.conversationId);
    }
  }, [
    isPublic, 
    publicConversation.conversationId, 
    authenticatedConversation.conversationId, 
    conversationId
  ]);

  // Log every state change for debugging
  console.log("[useConversationInitialization] State:", { 
    isFirstInteraction, 
    chatMessagesCount: chatMessages.length, 
    conversationId, 
    agentChatUserId: agentChatUser?.id,
    hasInitializedData,
    isPublic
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
