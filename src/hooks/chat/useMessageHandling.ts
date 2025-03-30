
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage } from '@/components/agent/chat/types';

export const useMessageHandling = (
  agent: any,
  organization: any,
  isPublic: boolean,
  chatMessages: ChatMessage[],
  setChatMessages: (messages: ChatMessage[]) => void,
  conversationId: string | null,
  setConversationId: (id: string | null) => void,
  previousResponseId: string | null,
  setPreviousResponseId: (id: string | null) => void,
  onError?: (message: string) => void
) => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSendMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return;
    
    if (!conversationId) {
      try {
        if (isPublic) {
          console.log("Creating public conversation for agent:", agent.id);
          const { data: newConversation, error } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: null
            })
            .select()
            .single();
          
          if (error) {
            console.error("Error creating public conversation:", error);
            throw new Error(error.message || "Failed to create conversation");
          }
          
          console.log("Created public conversation:", newConversation);
          setConversationId(newConversation.id);
          
          localStorage.setItem(`public_chat_${agent.public_id}`, newConversation.id);
        } else {
          const { data: newConversation, error } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: (await supabase.auth.getUser()).data.user?.id
            })
            .select()
            .single();
          
          if (error) throw error;
          
          setConversationId(newConversation.id);
        }
      } catch (error: any) {
        console.error("Error creating conversation:", error);
        if (onError) {
          onError(error.message || "Failed to create conversation. Please try again.");
        } else {
          toast({
            variant: "destructive",
            title: "Conversation Error",
            description: "Failed to create conversation. Please try again."
          });
        }
        return;
      }
    }
    
    const userMessage = {type: 'user' as const, content: messageText};
    setChatMessages([...chatMessages, userMessage]);
    setIsLoading(true);
    
    try {
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: messageText,
        role: 'user'
      });
      
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
      
      // Fetch rules and knowledge items for the organization
      let rules = [];
      let knowledgeItems = [];
      
      if (organization?.id) {
        // Fetch rules
        const { data: rulesData, error: rulesError } = await supabase
          .from('rules')
          .select('*')
          .eq('organization_id', organization.id);
          
        if (!rulesError && rulesData) {
          rules = rulesData;
          console.log(`Fetched ${rules.length} rules for organization`);
        }
        
        // Fetch knowledge items
        const { data: knowledgeData, error: knowledgeError } = await supabase
          .from('knowledge_items')
          .select('*')
          .eq('organization_id', organization.id)
          .eq('is_active', true);
          
        if (!knowledgeError && knowledgeData) {
          knowledgeItems = knowledgeData;
          console.log(`Fetched ${knowledgeItems.length} knowledge items for organization`);
        }
      }
      
      console.log("Calling Edge Function: chat-with-agent");
      
      // Get session token for authenticated requests
      let token = '';
      let authHeaders = {};
      
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (!sessionError && sessionData.session) {
          token = sessionData.session.access_token;
          
          // Set auth headers properly
          authHeaders = {
            'Authorization': `Bearer ${token}`,
            'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg'
          };
          
          console.log("Auth headers set for edge function call:", 
            { hasAuthHeader: !!authHeaders['Authorization'], hasApiKey: !!authHeaders['apikey'] });
        } else {
          console.log("No active session found for authenticated request");
        }
      } catch (sessionErr) {
        console.error("Error getting session:", sessionErr);
      }
      
      // Fix: Use the constant from client.ts instead of accessing protected property
      // Get the Supabase URL from the environment or use the hardcoded value from client.ts
      const SUPABASE_URL = "https://gvaimfxjrywshlnkxrbi.supabase.co";
      const response = await fetch(`${SUPABASE_URL}/functions/v1/chat-with-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({
          messages: [...chatMessages, userMessage],
          agent: agent,
          organization: organization,
          conversationId: conversationId,
          previousResponseId: previousResponseId,
          isPublic: isPublic,
          rules: rules,
          knowledgeItems: knowledgeItems
        })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error connecting to chat service:", response.status, errorText);
        throw new Error(`Error connecting to chat service: ${response.status}${errorText ? ' ' + errorText : ''}`);
      }
      
      const data = await response.json();
      
      // Process Markdown response
      const markdownContent = data.response;
      
      const agentResponse = {
        type: 'agent' as const,
        content: markdownContent,
        rawContent: markdownContent, // Store the raw markdown for potential future use
      };
      
      setChatMessages([...chatMessages, userMessage, agentResponse]);
      
      const { data: msgData } = await supabase.from('messages').insert({
        conversation_id: conversationId,
        content: data.response,
        role: 'assistant',
        openai_message_id: data.responseId
      }).select();
      
      if (data.responseId) {
        setPreviousResponseId(data.responseId);
      }
      
      console.log("OpenAI API usage:", data.usage);
    } catch (error: any) {
      console.error("Error calling OpenAI:", error);
      if (onError) {
        onError(error.message || "Failed to get a response from the AI service.");
      } else {
        toast({
          variant: "destructive",
          title: "Error getting response",
          description: error.message || "Failed to get a response from the AI service."
        });
      }
      
      setChatMessages([...chatMessages, userMessage, {
        type: 'agent',
        content: "I'm sorry, I encountered an error while processing your request. Please try again later."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    handleSendMessage
  };
};
