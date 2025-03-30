
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage, ConversationData } from '@/components/agent/chat/types';

export const useConversationInitialization = (
  agent: any,
  organization?: any,
  isPublic = false,
  onError?: (message: string) => void
) => {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const initializeConversation = async () => {
      if ((!user && !isPublic) || !agent) return;
      
      try {
        if (isPublic) {
          const storedConversationId = localStorage.getItem(`public_chat_${agent.public_id}`);
          if (storedConversationId) {
            setConversationId(storedConversationId);
            
            const { data: existingMessages, error: messagesError } = await supabase
              .from('messages')
              .select('*')
              .eq('conversation_id', storedConversationId)
              .order('created_at', { ascending: true });
              
            if (messagesError) throw messagesError;
            
            if (existingMessages && existingMessages.length > 0) {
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
              localStorage.removeItem(`public_chat_${agent.public_id}`);
              setConversationId(null);
            }
          }
          
          if (!storedConversationId && agent.welcome_message) {
            const welcomeMessage: ChatMessage = {
              type: 'agent',
              content: agent.welcome_message,
              timestamp: new Date().toISOString()
            };
            setChatMessages([welcomeMessage]);
          }
          
          return;
        }
        
        const { data: existingConversations, error: fetchError } = await supabase
          .from('conversations')
          .select('id, messages(id, content, role, created_at, openai_message_id)')
          .eq('user_id', user.id)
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
            const welcomeMessage: ChatMessage = {
              type: 'agent',
              content: agent.welcome_message,
              timestamp: new Date().toISOString()
            };
            setChatMessages([welcomeMessage]);
            
            const { data: msgData, error: msgError } = await supabase.from('messages').insert({
              conversation_id: conversation.id,
              content: agent.welcome_message,
              role: 'assistant'
            }).select();
            
            if (msgError) throw msgError;
            
            if (msgData && msgData[0].openai_message_id) {
              setPreviousResponseId(msgData[0].openai_message_id);
            }
          }
        } else {
          const { data: newConversation, error: createError } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: user.id
            })
            .select()
            .single();
          
          if (createError) throw createError;
          
          setConversationId(newConversation.id);
          
          if (agent.welcome_message) {
            const welcomeMessage: ChatMessage = {
              type: 'agent',
              content: agent.welcome_message,
              timestamp: new Date().toISOString()
            };
            setChatMessages([welcomeMessage]);
            
            const { data: msgData, error: msgError } = await supabase.from('messages').insert({
              conversation_id: newConversation.id,
              content: agent.welcome_message,
              role: 'assistant'
            }).select();
            
            if (msgError) throw msgError;
            
            if (msgData && msgData[0].openai_message_id) {
              setPreviousResponseId(msgData[0].openai_message_id);
            }
          }
        }
      } catch (error: any) {
        console.error("Error initializing conversation:", error);
        if (onError) {
          onError("Failed to initialize conversation. Please try again.");
        } else {
          toast({
            variant: "destructive",
            title: "Conversation Error",
            description: "Failed to initialize conversation. Please try again."
          });
        }
      }
    };
    
    initializeConversation();
  }, [user, agent, isPublic, onError, toast]);

  return {
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId
  };
};
