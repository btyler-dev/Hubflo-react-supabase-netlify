
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AgentChatUser } from '@/components/agent/chat/types';

type AgentChatUserData = {
  name?: string | null;
  email?: string | null;
};

export const useAgentChatUser = (
  isPublic: boolean,
  agentChatUserData: AgentChatUserData | null
) => {
  const [agentChatUser, setAgentChatUser] = useState<AgentChatUser | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initializeAgentChatUser = async () => {
      // Only proceed if public chat and we have user data and not already initialized
      if (!isPublic || !agentChatUserData || isInitialized) return;
      
      console.log("Initializing agent chat user with data:", agentChatUserData);
      
      try {
        // If email is provided, look for existing user with that email
        if (agentChatUserData.email) {
          const { data: existingUsers } = await supabase
            .from('agent_chat_users')
            .select('*')
            .eq('email', agentChatUserData.email)
            .limit(1);
            
          if (existingUsers && existingUsers.length > 0) {
            console.log("Found existing agent chat user:", existingUsers[0]);
            setAgentChatUser(existingUsers[0]);
            
            // Only update the name if it's provided and different
            if (agentChatUserData.name && existingUsers[0].name !== agentChatUserData.name) {
              await supabase
                .from('agent_chat_users')
                .update({ name: agentChatUserData.name, updated_at: new Date().toISOString() })
                .eq('id', existingUsers[0].id);
            }
            
            setIsInitialized(true);
            return;
          }
        }
        
        // Only create a new user if we have at least some data (name or email)
        if (agentChatUserData.name || agentChatUserData.email) {
          console.log("Creating new agent chat user with:", agentChatUserData);
          const { data: newUser, error } = await supabase
            .from('agent_chat_users')
            .insert({
              name: agentChatUserData.name || null,
              email: agentChatUserData.email || null,
              is_anonymous: !agentChatUserData.email // Mark as anonymous if no email provided
            })
            .select()
            .single();
            
          if (error) {
            console.error("Error creating agent chat user:", error);
            throw error;
          }
          
          console.log("Created new agent chat user:", newUser);
          setAgentChatUser(newUser);
        } else {
          console.log("No name or email provided, not creating agent chat user");
        }
        
        setIsInitialized(true);
      } catch (error) {
        console.error("Error initializing agent chat user:", error);
        setIsInitialized(true);
      }
    };
    
    initializeAgentChatUser();
  }, [isPublic, agentChatUserData, isInitialized]);
  
  console.log("useAgentChatUser state:", { agentChatUser, isInitialized, agentChatUserData });

  return { agentChatUser, setAgentChatUser };
};
