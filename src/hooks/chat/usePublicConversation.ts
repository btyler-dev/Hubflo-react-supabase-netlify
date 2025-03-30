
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

  useEffect(() => {
    // Skip if already initialized or if we don't have an agent
    if (isInitialized || !agent) return;
    
    const initializePublicConversation = async () => {
      try {
        console.log("Initializing public conversation for agent:", agent.id);
        const storedConversationId = localStorage.getItem(`public_chat_${agent.public_id}`);
        
        if (storedConversationId) {
          console.log("Found stored conversation ID:", storedConversationId);
          setConversationId(storedConversationId);
          
          const { data: existingMessages, error: messagesError } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', storedConversationId)
            .order('created_at', { ascending: true });
            
          if (messagesError) throw messagesError;
          
          if (existingMessages && existingMessages.length > 0) {
            console.log(`Found ${existingMessages.length} messages for existing conversation`);
            const formattedMessages = existingMessages.map(msg => ({
              type: msg.role === 'user' ? 'user' as const : 'agent' as const,
              content: msg.content,
              timestamp: msg.created_at || new Date().toISOString()
            }));
            
            setChatMessages(formattedMessages);
            
            const lastAssistantMsg = [...existingMessages]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .find(msg => msg.role === 'assistant');
              
            if (lastAssistantMsg?.openai_message_id) {
              setPreviousResponseId(lastAssistantMsg.openai_message_id);
            }
          } else {
            console.log("No messages found for stored conversation, but keeping conversationId");
            // We don't clear conversationId anymore, as it may still be valid
            // Just no messages yet or they were deleted
          }
        }
        
        // No more welcome message here - we're using the auth form instead
        
        setIsInitialized(true);
      } catch (error) {
        console.error("Error initializing public conversation:", error);
        setIsInitialized(true);
      }
    };
    
    initializePublicConversation();
  }, [agent, isInitialized, chatMessages.length]);

  console.log("usePublicConversation state:", { 
    conversationId, 
    messageCount: chatMessages.length, 
    isInitialized,
    hasAgentChatUser: !!agentChatUser
  });

  return {
    conversationId,
    setConversationId,
    chatMessages,
    setChatMessages,
    previousResponseId,
    setPreviousResponseId
  };
};
