
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// Time in milliseconds before a conversation is auto-closed
const AUTO_CLOSE_TIMEOUT = 10 * 60 * 1000; // 10 minutes

export const useConversationAutoClose = (
  conversationId: string | null,
  enabled: boolean = true
) => {
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const { toast } = useToast();

  // Update last activity timestamp on user interaction
  useEffect(() => {
    if (enabled && conversationId) {
      setLastActivity(Date.now());
    }
  }, [conversationId, enabled]);
  
  // Set up auto-close timer
  useEffect(() => {
    if (!enabled || !conversationId) return;
    
    const checkInactivity = async () => {
      const now = Date.now();
      const inactivePeriod = now - lastActivity;
      
      if (inactivePeriod >= AUTO_CLOSE_TIMEOUT) {
        console.log(`Conversation ${conversationId} inactive for ${inactivePeriod}ms, auto-closing`);
        
        try {
          // Update conversation status in database
          const { error } = await supabase
            .from('conversations')
            .update({ 
              state: 'completed',
              updated_at: new Date().toISOString()
            })
            .eq('id', conversationId);
            
          if (error) {
            console.error("Error auto-closing conversation:", error);
            return;
          }
          
          // Now call the extract-form-fields edge function
          const { data, error: extractError } = await supabase.functions.invoke('extract-form-fields', {
            body: {
              conversationId: conversationId,
              agentId: null // The function will handle the lookup
            }
          });
          
          if (extractError) {
            console.error("Error extracting form fields:", extractError);
          } else {
            console.log("Form fields extraction complete:", data);
          }
          
          toast({
            title: "Conversation closed",
            description: "This conversation has been automatically closed due to inactivity.",
          });
        } catch (err) {
          console.error("Error in auto-close process:", err);
        }
      }
    };
    
    // Check every minute
    const intervalId = setInterval(checkInactivity, 60 * 1000);
    
    return () => clearInterval(intervalId);
  }, [conversationId, lastActivity, toast, enabled]);
  
  // Reset timer function to be called on user activity
  const resetTimer = () => {
    setLastActivity(Date.now());
  };
  
  return { resetTimer };
};
