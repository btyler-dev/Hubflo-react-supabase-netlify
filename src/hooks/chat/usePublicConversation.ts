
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
      localStorage.setItem(`public_chat_${agent.public_id}`, conversationId);
      console.log("Persisted conversation ID to localStorage:", conversationId);
    }
  }, [conversationId, agent?.public_id]);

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
          
          // Fetch messages for this conversation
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
            
            // Find the last assistant message and store its OpenAI ID
            const lastAssistantMsg = [...existingMessages]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .find(msg => msg.role === 'assistant');
              
            if (lastAssistantMsg?.openai_message_id) {
              setPreviousResponseId(lastAssistantMsg.openai_message_id);
            }
          } else {
            console.log("No messages found for stored conversation, but keeping conversationId");
          }
        }
        
        setIsInitialized(true);
        setIsLoading(false);
      } catch (error) {
        console.error("Error initializing public conversation:", error);
        setIsInitialized(true);
        setIsLoading(false);
      }
    };
    
    initializePublicConversation();
  }, [agent, isInitialized, agentChatUser]);

  console.log("usePublicConversation state:", { 
    conversationId, 
    messageCount: chatMessages.length, 
    isInitialized,
    hasAgentChatUser: !!agentChatUser,
    isLoading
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
