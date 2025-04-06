import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AUTO_CLOSE_TIMEOUT_MINUTES } from '@/components/agent/chat/types';

export const useConversationAutoClose = (conversationId: string | null, isActive: boolean = true) => {
  useEffect(() => {
    if (!conversationId || !isActive) return;
    
    console.log(`Setting up auto-close monitoring for conversation: ${conversationId}`);
    
    // Set up interval to ping the conversation to keep it active while the user has the window open
    const keepAliveInterval = setInterval(async () => {
      if (!conversationId) return;
      
      try {
        // Update the conversation's updated_at timestamp without changing any data
        // This keeps the conversation "active" while the user has the window open
        await supabase
          .from('conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', conversationId);
          
        console.log(`Conversation ${conversationId} activity timestamp refreshed`);
      } catch (error) {
        console.error('Error refreshing conversation activity timestamp:', error);
      }
    }, (AUTO_CLOSE_TIMEOUT_MINUTES / 2) * 60 * 1000); // Refresh halfway through the timeout period
    
    // Clean up interval on unmount
    return () => {
      clearInterval(keepAliveInterval);
    };
  }, [conversationId, isActive]);
};
