
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage, AgentChatUser } from '@/components/agent/chat/types';

export const usePublicConversation = (
  agent: any,
  agentChatUser: AgentChatUser | null
) => {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // This effect handles the persistence of conversation state
  useEffect(() => {
    // If we have a conversation ID and agent public ID, persist it to localStorage
    if (conversationId && agent?.public_id) {
      console.log("[usePublicConversation] Persisting conversation ID to localStorage:", conversationId);
      localStorage.setItem(`public_chat_${agent.public_id}`, conversationId);
      
      // Also persist message count for debugging
      if (chatMessages.length > 0) {
        console.log("[usePublicConversation] Persisting message count:", chatMessages.length);
        localStorage.setItem(`public_chat_${agent.public_id}_message_count`, String(chatMessages.length));
      }
    }
  }, [conversationId, agent?.public_id, chatMessages.length]);

  useEffect(() => {
    // Skip if already initialized or if we don't have an agent
    if (isInitialized || !agent) {
      console.log("[usePublicConversation] Skipping initialization:", { isInitialized, hasAgent: !!agent });
      return;
    }
    
    const initializePublicConversation = async () => {
      try {
        console.log("[usePublicConversation] Initializing public conversation for agent:", agent.id);
        console.log("[usePublicConversation] Agent public_id:", agent.public_id);
        
        const storedConversationId = localStorage.getItem(`public_chat_${agent.public_id}`);
        const storedMessageCount = localStorage.getItem(`public_chat_${agent.public_id}_message_count`);
        
        console.log("[usePublicConversation] localStorage data:", { 
          storedConversationId, 
          storedMessageCount,
          storageKey: `public_chat_${agent.public_id}`
        });
        
        if (storedConversationId) {
          console.log("[usePublicConversation] Found stored conversation ID:", storedConversationId);
          setConversationId(storedConversationId);
          
          // Fetch messages for this conversation
          const { data: existingMessages, error: messagesError } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', storedConversationId)
            .order('created_at', { ascending: true });
            
          if (messagesError) {
            console.error("[usePublicConversation] Error fetching messages:", messagesError);
            throw messagesError;
          }
          
          if (existingMessages && existingMessages.length > 0) {
            console.log(`[usePublicConversation] Found ${existingMessages.length} messages for existing conversation`);
            const formattedMessages = existingMessages.map(msg => ({
              type: msg.role === 'user' ? 'user' as const : 'agent' as const,
              content: msg.content,
              timestamp: msg.created_at || new Date().toISOString()
            }));
            
            console.log("[usePublicConversation] Setting formatted messages:", formattedMessages.length);
            setChatMessages(formattedMessages);
            
            // Find the last assistant message and store its OpenAI ID
            const lastAssistantMsg = [...existingMessages]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .find(msg => msg.role === 'assistant');
              
            if (lastAssistantMsg?.openai_message_id) {
              console.log("[usePublicConversation] Setting previous response ID:", lastAssistantMsg.openai_message_id);
              setPreviousResponseId(lastAssistantMsg.openai_message_id);
            }
          } else {
            console.log("[usePublicConversation] No messages found for stored conversation, but keeping conversationId");
          }
        } else {
          console.log("[usePublicConversation] No stored conversation found");
        }
        
        setIsInitialized(true);
        setIsLoading(false);
      } catch (error) {
        console.error("[usePublicConversation] Error initializing public conversation:", error);
        setIsInitialized(true);
        setIsLoading(false);
      }
    };
    
    initializePublicConversation();
  }, [agent, isInitialized, agentChatUser]);

  // Debug log on every render
  console.log("[usePublicConversation] state:", { 
    conversationId, 
    messageCount: chatMessages.length, 
    isInitialized,
    hasAgentChatUser: !!agentChatUser,
    isLoading,
    agentId: agent?.id,
    agentPublicId: agent?.public_id
  });

  return {
    conversationId,
    setConversationId,
    chatMessages,
    setChatMessages,
    previousResponseId,
    setPreviousResponseId,
    isLoading
  };
};
