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
    // Skip if we've already initialized the data
    if (hasInitializedData) return;
    
    const updateFromLoadedConversation = () => {
      if (isPublic && publicConversation.chatMessages.length > 0) {
        console.log("Updating state from public conversation with", publicConversation.chatMessages.length, "messages");
        setConversationId(publicConversation.conversationId);
        setPreviousResponseId(publicConversation.previousResponseId);
        setChatMessages(publicConversation.chatMessages);
        
        // Only set first interaction to false if we have more than just the welcome message
        if (publicConversation.chatMessages.length > 1) {
          setIsFirstInteraction(false);
        }
        
        setHasInitializedData(true);
      } else if (!isPublic && authenticatedConversation.chatMessages.length > 0) {
        console.log("Updating state from authenticated conversation with", authenticatedConversation.chatMessages.length, "messages");
        setConversationId(authenticatedConversation.conversationId);
        setPreviousResponseId(authenticatedConversation.previousResponseId);
        setChatMessages(authenticatedConversation.chatMessages);
        
        // Only set first interaction to false if we have more than just the welcome message
        if (authenticatedConversation.chatMessages.length > 1) {
          setIsFirstInteraction(false);
        }
        
        setHasInitializedData(true);
      }
    };
    
    // Only try to update if we have data to update from
    if ((isPublic && publicConversation.chatMessages.length > 0) || 
        (!isPublic && authenticatedConversation.chatMessages.length > 0)) {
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

  // Keep the conversation ID in sync with the actual source when it changes
  useEffect(() => {
    if (isPublic && publicConversation.conversationId && publicConversation.conversationId !== conversationId) {
      console.log("Syncing conversation ID from public conversation:", publicConversation.conversationId);
      setConversationId(publicConversation.conversationId);
    } else if (!isPublic && authenticatedConversation.conversationId && authenticatedConversation.conversationId !== conversationId) {
      console.log("Syncing conversation ID from authenticated conversation:", authenticatedConversation.conversationId);
      setConversationId(authenticatedConversation.conversationId);
    }
  }, [
    isPublic, 
    publicConversation.conversationId, 
    authenticatedConversation.conversationId, 
    conversationId
  ]);

  console.log("useConversationInitialization state:", { 
    isFirstInteraction, 
    chatMessages: chatMessages.length, 
    conversationId, 
    agentChatUser: agentChatUser?.id,
    hasInitializedData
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
