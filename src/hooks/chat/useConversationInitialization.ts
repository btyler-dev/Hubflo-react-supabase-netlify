import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage, ConversationData, AgentChatUser } from '@/components/agent/chat/types';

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
  const [agentChatUser, setAgentChatUser] = useState<AgentChatUser | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const initializeAgentChatUser = async () => {
      if (!isPublic || !agentChatUserData) return;
      
      try {
        if (agentChatUserData.email) {
          const { data: existingUsers } = await supabase
            .from('agent_chat_users')
            .select('*')
            .eq('email', agentChatUserData.email)
            .limit(1);
            
          if (existingUsers && existingUsers.length > 0) {
            console.log("Found existing agent chat user:", existingUsers[0]);
            setAgentChatUser(existingUsers[0]);
            
            if (agentChatUserData.name && existingUsers[0].name !== agentChatUserData.name) {
              await supabase
                .from('agent_chat_users')
                .update({ name: agentChatUserData.name, updated_at: new Date() })
                .eq('id', existingUsers[0].id);
            }
            
            return;
          }
        }
        
        if (agentChatUserData.name || agentChatUserData.email) {
          console.log("Creating new agent chat user with:", agentChatUserData);
          const { data: newUser, error } = await supabase
            .from('agent_chat_users')
            .insert({
              name: agentChatUserData.name || null,
              email: agentChatUserData.email || null,
              is_anonymous: false
            })
            .select()
            .single();
            
          if (error) {
            console.error("Error creating agent chat user:", error);
            throw error;
          }
          
          setAgentChatUser(newUser);
        }
      } catch (error) {
        console.error("Error initializing agent chat user:", error);
      }
    };
    
    initializeAgentChatUser();
  }, [isPublic, agentChatUserData]);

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
              
              const { data: conversation } = await supabase
                .from('conversations')
                .select('agent_chat_user_id')
                .eq('id', storedConversationId)
                .single();
                
              if (conversation?.agent_chat_user_id) {
                const { data: chatUser } = await supabase
                  .from('agent_chat_users')
                  .select('*')
                  .eq('id', conversation.agent_chat_user_id)
                  .single();
                  
                if (chatUser) {
                  setAgentChatUser(chatUser);
                }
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
    setPreviousResponseId,
    agentChatUser,
    setAgentChatUser
  };
};
