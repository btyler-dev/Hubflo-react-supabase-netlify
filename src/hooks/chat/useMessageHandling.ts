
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
    
    // Create or get conversation ID
    let currentConversationId = conversationId;
    if (!currentConversationId) {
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
          currentConversationId = newConversation.id;
          setConversationId(currentConversationId);
          
          localStorage.setItem(`public_chat_${agent.public_id}`, currentConversationId);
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
          
          currentConversationId = newConversation.id;
          setConversationId(currentConversationId);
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
    
    // Add user message to chat
    const userMessage = {type: 'user' as const, content: messageText};
    const updatedMessages = [...chatMessages, userMessage];
    setChatMessages(updatedMessages);
    setIsLoading(true);
    
    try {
      // Save user message to database
      await supabase.from('messages').insert({
        conversation_id: currentConversationId,
        content: messageText,
        role: 'user'
      });
      
      // Update conversation timestamp
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', currentConversationId);
      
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
      
      // Add temporary agent response with empty content
      const tempAgentResponse = {
        type: 'agent' as const,
        content: '',
        isStreaming: true,
      };
      
      setChatMessages([...updatedMessages, tempAgentResponse]);
      
      // Call the chat function
      // Using the project ID from supabase/config.toml to construct the URL
      const apiUrl = 'https://gvaimfxjrywshlnkxrbi.supabase.co/functions/v1/chat-with-agent';
      
      // Get authentication token for private chats
      let token = '';
      let authHeaders: Record<string, string> = {};
      
      if (!isPublic) {
        try {
          // Get the current session to retrieve the access token
          const { data: sessionData, error } = await supabase.auth.getSession();
          
          if (error) {
            console.error("Error getting auth session:", error);
            throw new Error("Authentication failed: " + error.message);
          }
          
          if (!sessionData?.session?.access_token) {
            console.error("No access token found in session");
            throw new Error("Authentication failed: No access token");
          }
          
          token = sessionData.session.access_token;
          
          // Set auth headers properly using the publicly accessible API key from the environment
          // Instead of trying to access the protected supabaseKey property
          authHeaders = {
            'Authorization': `Bearer ${token}`,
            'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg'
          };
          
          // Log full authentication details to help debug
          console.log("Authentication details:", {
            hasSession: !!sessionData.session,
            hasToken: !!token,
            tokenLength: token ? token.length : 0,
            headers: {
              authorization: authHeaders.Authorization ? `Bearer ${token.substring(0, 10)}...` : 'none',
              apikey: authHeaders.apikey ? `${authHeaders.apikey.substring(0, 10)}...` : 'none'
            }
          });
        } catch (authError: any) {
          console.error("Error getting auth session:", authError);
          throw new Error("Authentication failed: " + authError.message);
        }
      } else {
        // For public chats, only include the anon API key
        authHeaders = {
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg'
        };
      }
      
      console.log("Chat streaming triggered");
      console.log("API URL:", apiUrl);
      
      // Prepare request headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...authHeaders
      };
      
      console.log("Final request headers:", {
        contentType: headers['Content-Type'],
        authorization: headers.Authorization ? 'Bearer token present' : 'No Bearer token',
        apikey: headers.apikey ? 'API key present' : 'No API key'
      });
      
      // Call the streaming chat function
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          messages: updatedMessages,
          agent: agent,
          organization: organization,
          conversationId: currentConversationId,
          previousResponseId: previousResponseId,
          isPublic: isPublic,
          rules: rules,
          knowledgeItems: knowledgeItems
        }),
        credentials: 'include' // Include credentials in the request
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Error connecting to chat service: ${response.status}`, errorText);
        throw new Error(`Error connecting to chat service: ${response.status}`);
      }
      
      // Set up event source for streaming
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Failed to initialize stream reader');
      }
      
      let streamContent = '';
      let responseId: string | null = null;
      
      // Read from the stream
      const decoder = new TextDecoder();
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const eventLines = chunk.split('\n\n');
        
        for (const eventLine of eventLines) {
          if (!eventLine.trim()) continue;
          
          const dataMatch = eventLine.match(/^data: (.+)$/m);
          if (!dataMatch) continue;
          
          try {
            const eventData = JSON.parse(dataMatch[1]);
            
            if (eventData.type === 'chunk') {
              // Update the streamed content
              streamContent += eventData.content;
              
              // Update the UI with the current streamed content
              setChatMessages([
                ...updatedMessages, 
                {
                  type: 'agent',
                  content: streamContent,
                  isStreaming: true
                }
              ]);
            } 
            else if (eventData.type === 'complete') {
              // Save the final response ID for conversation continuity
              if (eventData.responseId) {
                responseId = eventData.responseId;
                setPreviousResponseId(responseId);
              }
              
              // Update UI with complete response and remove streaming flag
              setChatMessages([
                ...updatedMessages, 
                {
                  type: 'agent',
                  content: eventData.response,
                  rawContent: eventData.response,
                  isStreaming: false
                }
              ]);
              
              console.log("OpenAI API usage:", eventData.usage);
              break;
            }
            else if (eventData.type === 'error') {
              throw new Error(eventData.error || 'Error in streaming response');
            }
          } catch (e) {
            console.error("Error processing event data:", e);
          }
        }
      }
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
      
      setChatMessages([...updatedMessages, {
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
