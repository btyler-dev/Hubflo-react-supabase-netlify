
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
      setChatMessages(prev => [
        ...prev,
        {
          type: 'system',
          content: 'Conversation completed and submitted',
          timestamp: new Date().toISOString()
        }
      ]);
      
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
