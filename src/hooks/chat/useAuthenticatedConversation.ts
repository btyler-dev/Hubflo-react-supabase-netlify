
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from '@/components/agent/chat/types';
import { useToast } from '@/hooks/use-toast';

export const useAuthenticatedConversation = (
  agent: any,
  userId: string | undefined,
  onError?: (message: string) => void
) => {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const initializeAuthenticatedConversation = async () => {
      if (!userId || !agent) return;
      
      try {
        const { data: existingConversations, error: fetchError } = await supabase
          .from('conversations')
          .select('id, messages(id, content, role, created_at, openai_message_id)')
          .eq('user_id', userId)
          .eq('agent_id', agent.id)
          .order('updated_at', { ascending: false })
          .limit(1);
        
        if (fetchError) throw fetchError;
        
        if (existingConversations && existingConversations.length > 0) {
          const conversation = existingConversations[0];
          setConversationId(conversation.id);
          
          if (conversation.messages && conversation.messages.length > 0) {
            const formattedMessages = conversation.messages
              .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
              .map(msg => ({
                type: msg.role === 'user' ? 'user' as const : 'agent' as const,
                content: msg.content,
                timestamp: msg.created_at || new Date().toISOString()
              }));
            
            setChatMessages(formattedMessages);
            
            const lastAssistantMsg = [...conversation.messages]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .find(msg => msg.role === 'assistant');
              
            if (lastAssistantMsg?.openai_message_id) {
              setPreviousResponseId(lastAssistantMsg.openai_message_id);
            }
          } else if (agent.welcome_message) {
            await addWelcomeMessage(conversation.id, agent.welcome_message);
          }
        } else {
          await createNewConversation(userId, agent);
        }
      } catch (error: any) {
        console.error("Error initializing conversation:", error);
        handleError(error.message || "Failed to initialize conversation. Please try again.");
      }
    };
    
    const createNewConversation = async (userId: string, agent: any) => {
      const { data: newConversation, error: createError } = await supabase
        .from('conversations')
        .insert({
          agent_id: agent.id,
          user_id: userId
        })
        .select()
        .single();
      
      if (createError) throw createError;
      
      setConversationId(newConversation.id);
      
      if (agent.welcome_message) {
        await addWelcomeMessage(newConversation.id, agent.welcome_message);
      }
    };
    
    const addWelcomeMessage = async (conversationId: string, welcomeMessage: string) => {
      const welcomeMsg: ChatMessage = {
        type: 'agent',
        content: welcomeMessage,
        timestamp: new Date().toISOString()
      };
      setChatMessages([welcomeMsg]);
      
      const { data: msgData, error: msgError } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: welcomeMessage,
        role: 'assistant'
      }).select();
      
      if (msgError) throw msgError;
      
      if (msgData && msgData[0].openai_message_id) {
        setPreviousResponseId(msgData[0].openai_message_id);
      }
    };
    
    const handleError = (errorMessage: string) => {
      if (onError) {
        onError(errorMessage);
      } else {
        toast({
          variant: "destructive",
          title: "Conversation Error",
          description: errorMessage
        });
      }
    };
    
    initializeAuthenticatedConversation();
  }, [userId, agent, onError, toast]);

  return {
    conversationId,
    setConversationId,
    chatMessages,
    setChatMessages,
    previousResponseId,
    setPreviousResponseId
  };
};
