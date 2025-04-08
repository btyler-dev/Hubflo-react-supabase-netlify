
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ChatMessage, ConversationState } from "@/components/agent/chat/types";

export const useConversationClosing = (
  conversationId: string | null,
  setChatMessages: (messages: ChatMessage[]) => void,
  setConversationState: (state: ConversationState) => void,
  agentId: string,
  onError?: (message: string) => void
) => {
  const { toast } = useToast();
  const [isClosing, setIsClosing] = useState(false);

  const handleCloseConversation = async () => {
    if (!conversationId || isClosing) return;
    
    setIsClosing(true);
    
    try {
      // Update conversation state to 'completed' in the database
      await supabase
        .from('conversations')
        .update({ 
          state: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);
      
      // Call the extract-form-fields function
      try {
        console.log("Manual closing: Calling extract-form-fields function");
        const { data, error } = await supabase.functions.invoke('extract-form-fields', {
          body: {
            conversationId,
            agentId
          }
        });
        
        if (error) {
          console.error("Error extracting form fields:", error);
        } else {
          console.log("Form fields extracted successfully:", data);
        }
      } catch (err) {
        console.error("Error calling extract-form-fields:", err);
      }
      
      // Add a system message indicating the conversation was manually closed
      // Fix: Create the new messages array directly rather than using a function updater
      const systemMessage: ChatMessage = {
        type: 'system',
        content: 'Conversation completed and submitted',
        timestamp: new Date().toISOString()
      };
      
      // Get current messages and append the new system message
      const { data: messagesData } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
        
      // Transform to ChatMessage format if data exists, or use existing messages
      let currentMessages: ChatMessage[] = [];
      if (messagesData && messagesData.length > 0) {
        currentMessages = messagesData.map((msg: any) => ({
          type: msg.role === 'user' ? 'user' : msg.role === 'assistant' ? 'agent' : 'system',
          content: msg.content,
          timestamp: msg.created_at
        }));
      }
      
      // Add the system message to the array
      setChatMessages([...currentMessages, systemMessage]);
      
      // Set conversation state to completed so the ThankYouScreen appears
      setConversationState('completed');
      
    } catch (error) {
      console.error("Error closing conversation:", error);
      if (onError) {
        onError("Failed to close conversation. Please try again.");
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to close conversation. Please try again."
        });
      }
    } finally {
      setIsClosing(false);
    }
  };

  return { handleCloseConversation, isClosing };
};
