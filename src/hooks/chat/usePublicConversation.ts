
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

  // This effect handles the persistence of conversation state to localStorage
  useEffect(() => {
    if (!agent?.public_id || !conversationId) return;
    
    const storageKey = `public_chat_${agent.public_id}`;
    console.log("[usePublicConversation] Persisting conversation ID to localStorage:", conversationId, "using key:", storageKey);
    
    try {
      localStorage.setItem(storageKey, conversationId);
      
      // Also persist message count for debugging
      if (chatMessages.length > 0) {
        localStorage.setItem(`${storageKey}_message_count`, String(chatMessages.length));
        console.log(`[usePublicConversation] Saved message count: ${chatMessages.length}`);
      }
    } catch (error) {
      console.error("[usePublicConversation] Error saving to localStorage:", error);
    }
  }, [conversationId, agent?.public_id, chatMessages.length]);

  // Load conversation from localStorage and fetch messages on initialization
  useEffect(() => {
    if (isInitialized || !agent?.public_id) return;
    
    const initializePublicConversation = async () => {
      try {
        setIsLoading(true);
        const storageKey = `public_chat_${agent.public_id}`;
        const storedConversationId = localStorage.getItem(storageKey);
        const storedMessageCount = localStorage.getItem(`${storageKey}_message_count`);
        
        console.log("[usePublicConversation] Checking localStorage:", {
          key: storageKey,
          conversationId: storedConversationId,
          messageCount: storedMessageCount
        });
        
        if (storedConversationId) {
          // Validate the conversation ID format (basic UUID check)
          const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(storedConversationId);
          
          if (!isValidUUID) {
            console.warn("[usePublicConversation] Invalid conversation ID format, clearing localStorage");
            localStorage.removeItem(storageKey);
            localStorage.removeItem(`${storageKey}_message_count`);
          } else {
            console.log("[usePublicConversation] Found valid stored conversation ID:", storedConversationId);
            setConversationId(storedConversationId);
            
            // Fetch messages for this conversation from Supabase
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
              console.log(`[usePublicConversation] Found ${existingMessages.length} messages for conversation ${storedConversationId}`);
              
              const formattedMessages = existingMessages.map(msg => ({
                type: msg.role === 'user' ? 'user' as const : 'agent' as const,
                content: msg.content,
                timestamp: msg.created_at || new Date().toISOString()
              }));
              
              setChatMessages(formattedMessages);
              console.log("[usePublicConversation] Successfully set chat messages:", formattedMessages.length);
              
              // Find the last assistant message and store its OpenAI ID
              const lastAssistantMsg = [...existingMessages]
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .find(msg => msg.role === 'assistant');
                
              if (lastAssistantMsg?.openai_message_id) {
                setPreviousResponseId(lastAssistantMsg.openai_message_id);
                console.log("[usePublicConversation] Set previous response ID:", lastAssistantMsg.openai_message_id);
              }
            } else {
              console.log("[usePublicConversation] No messages found for stored conversation ID:", storedConversationId);
            }
          }
        } else {
          console.log("[usePublicConversation] No stored conversation found in localStorage");
        }
      } catch (error) {
        console.error("[usePublicConversation] Error initializing public conversation:", error);
      } finally {
        setIsInitialized(true);
        setIsLoading(false);
      }
    };
    
    initializePublicConversation();
  }, [agent?.public_id, isInitialized]);

  // Debug log on every render
  console.log("[usePublicConversation] State:", { 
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
