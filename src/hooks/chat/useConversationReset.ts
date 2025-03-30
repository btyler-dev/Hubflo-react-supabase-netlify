
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage } from '@/components/agent/chat/types';

export const useConversationReset = (
  agent: any,
  isPublic: boolean,
  isLoading: boolean,
  chatMessages: ChatMessage[],
  setChatMessages: (messages: ChatMessage[]) => void,
  conversationId: string | null,
  setConversationId: (id: string | null) => void,
  setPreviousResponseId: (id: string | null) => void
) => {
  const { toast } = useToast();

  const handleResetConversation = async () => {
    if (isLoading) return;
    
    console.log("[useConversationReset] Resetting conversation");
    setChatMessages([]);
    setPreviousResponseId(null);
    
    if (isPublic) {
      // For public chats, clear the localStorage value
      if (agent?.public_id) {
        console.log(`[useConversationReset] Clearing localStorage for public_chat_${agent.public_id}`);
        
        // Make sure we clear all related storage keys
        localStorage.removeItem(`public_chat_${agent.public_id}`);
        localStorage.removeItem(`public_chat_${agent.public_id}_message_count`);
        
        // Important: Set conversationId to null AFTER clearing localStorage
        setConversationId(null);
      }
      
      // Add welcome message if available
      if (agent.welcome_message) {
        console.log("[useConversationReset] Adding welcome message");
        const welcomeMessage: ChatMessage = {
          type: 'agent',
          content: agent.welcome_message,
          timestamp: new Date().toISOString()
        };
        setChatMessages([welcomeMessage]);
      }
    } else if (conversationId) {
      // For authenticated chats, clear the messages in the database
      try {
        console.log(`[useConversationReset] Deleting messages for conversation ${conversationId}`);
        await supabase
          .from('messages')
          .delete()
          .eq('conversation_id', conversationId);
        
        // Add welcome message if available
        if (agent.welcome_message) {
          console.log("[useConversationReset] Adding welcome message to authenticated chat");
          const welcomeMessage: ChatMessage = {
            type: 'agent',
            content: agent.welcome_message,
            timestamp: new Date().toISOString()
          };
          setChatMessages([welcomeMessage]);
          
          // Save welcome message to database
          const { data } = await supabase.from('messages').insert({
            conversation_id: conversationId,
            content: agent.welcome_message,
            role: 'assistant'
          }).select();
          
          if (data && data[0].openai_message_id) {
            setPreviousResponseId(data[0].openai_message_id);
          }
        }
      } catch (error) {
        console.error("[useConversationReset] Error resetting conversation:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to reset conversation. Please try again."
        });
      }
    }
  };

  const canResetConversation = chatMessages.length > (agent?.welcome_message ? 1 : 0);

  return {
    canResetConversation,
    handleResetConversation
  };
};
