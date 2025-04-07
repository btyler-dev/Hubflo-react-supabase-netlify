
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage, AgentChatUser } from '@/components/agent/chat/types';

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
  agentChatUser: AgentChatUser | null,
  setAgentChatUser: (user: AgentChatUser | null) => void,
  setIsFirstInteraction?: (value: boolean) => void,
  onError?: (message: string) => void
) => {
  const [isLoading, setIsLoading] = useState(false);
  const [conversationState, setConversationState] = useState<'open' | 'completed'>('open');
  const { toast } = useToast();

  const handleSendMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return;
    
    // Create user message object
    const userMessage: ChatMessage = {
      type: 'user', 
      content: messageText,
      timestamp: new Date().toISOString()
    };
    
    // Immediately update UI with user message
    setChatMessages([...chatMessages, userMessage]);
    
    // Set loading state after adding the user message
    setIsLoading(true);
    
    let currentConversationId = conversationId;
    let currentAgentChatUser = agentChatUser;
    
    // Continue with conversation creation if needed
    if (!conversationId) {
      try {
        if (isPublic) {
          console.log("Creating public conversation for agent:", agent.id);
          
          // Only proceed if we have an agent chat user
          if (!currentAgentChatUser) {
            console.log("No agent chat user found, creating one...");
            
            // For public chats, create a user based on the auth form data
            try {
              // This should eventually be refactored to avoid duplicating user creation logic
              const { data: newChatUser, error: chatUserError } = await supabase
                .from('agent_chat_users')
                .insert({
                  name: "Anonymous User", // Fallback name
                  is_anonymous: true
                })
                .select()
                .single();
                
              if (chatUserError) {
                console.error("Error creating anonymous user:", chatUserError);
                throw new Error(chatUserError.message || "Failed to create user");
              }
              
              currentAgentChatUser = newChatUser;
              setAgentChatUser(newChatUser);
              console.log("Created fallback agent chat user:", newChatUser);
            } catch (userErr) {
              console.error("Failed to create fallback user:", userErr);
              if (onError) {
                onError("Please provide your contact information before starting the chat.");
              } else {
                toast({
                  variant: "destructive",
                  title: "Information Required",
                  description: "Please provide your contact information before starting the chat."
                });
              }
              // Reset loading state if there's an error
              setIsLoading(false);
              return;
            }
          }
          
          // Create conversation with agent_chat_user_id
          const { data: newConversation, error } = await supabase
            .from('conversations')
            .insert({
              agent_id: agent.id,
              user_id: null,
              agent_chat_user_id: currentAgentChatUser.id,
              state: 'open' // Set initial state to open
            })
            .select()
            .single();
          
          if (error) {
            console.error("Error creating public conversation:", error);
            throw new Error(error.message || "Failed to create conversation");
          }
          
          console.log("Created public conversation:", newConversation);
          currentConversationId = newConversation.id;
          setConversationId(newConversation.id);
          
          if (agent.public_id) {
            localStorage.setItem(`public_chat_${agent.public_id}`, newConversation.id);
          }
        } else {
          try {
            const userId = (await supabase.auth.getUser()).data.user?.id;
            if (!userId) {
              throw new Error("User not authenticated");
            }
            
            const { data: newConversation, error } = await supabase
              .from('conversations')
              .insert({
                agent_id: agent.id,
                user_id: userId,
                state: 'open' // Set initial state to open
              })
              .select()
              .single();
            
            if (error) throw error;
            
            currentConversationId = newConversation.id;
            setConversationId(newConversation.id);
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
            // Reset loading state if there's an error
            setIsLoading(false);
            return;
          }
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
        // Reset loading state if there's an error
        setIsLoading(false);
        return;
      }
    }
    
    // If we still don't have a chat user for public chat, we can't proceed
    if (isPublic && !currentAgentChatUser) {
      if (onError) {
        onError("Please provide your contact information before starting the chat.");
      }
      setIsLoading(false);
      return;
    }
    
    try {
      // Insert user message into the database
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
        console.log(`Attempting to fetch rules and knowledge for organization: ${organization.id}`);
        
        try {
          // Fetch rules
          const { data: rulesData, error: rulesError } = await supabase
            .from('rules')
            .select('*')
            .eq('organization_id', organization.id);
            
          if (rulesError) {
            console.error("Error fetching rules:", rulesError);
          } else if (rulesData) {
            rules = rulesData;
            console.log(`Fetched ${rules.length} rules for organization`);
          } else {
            console.log("No rules data returned from the query");
          }
        } catch (rulesFetchError) {
          console.error("Exception during rules fetch:", rulesFetchError);
        }
        
        try {
          // Fetch knowledge items
          const { data: knowledgeData, error: knowledgeError } = await supabase
            .from('knowledge_items')
            .select('*')
            .eq('organization_id', organization.id)
            .eq('is_active', true);
            
          if (knowledgeError) {
            console.error("Error fetching knowledge items:", knowledgeError);
          } else if (knowledgeData) {
            knowledgeItems = knowledgeData;
            console.log(`Fetched ${knowledgeItems.length} knowledge items for organization`);
          } else {
            console.log("No knowledge data returned from the query");
          }
        } catch (knowledgeFetchError) {
          console.error("Exception during knowledge fetch:", knowledgeFetchError);
        }
      } else {
        console.warn("No organization ID available, skipping rules and knowledge fetch");
      }
      
      // Get the agent with organization data if not already included
      let agentWithOrg = agent;
      if (organization && !agent.organization) {
        agentWithOrg = {
          ...agent,
          organization: organization
        };
      }
      
      // Fetch form fields progress to help debug the looping issue
      if (currentConversationId && organization) {
        try {
          const { data: formFields } = await supabase
            .from('form_fields')
            .select('*')
            .eq('agent_id', agent.id);
            
          const { data: formValues } = await supabase
            .from('conversation_field_values')
            .select('*')
            .eq('conversation_id', currentConversationId);
            
          // Add this debug info to the organization object temporarily
          // This doesn't modify the database, just our local object for debugging
          agentWithOrg.organization.form_fields = formFields || [];
          agentWithOrg.organization.form_data = formValues || [];
          
          console.log("Debug form data:", {
            fields: formFields,
            values: formValues
          });
        } catch (err) {
          console.error("Error fetching form field data for debugging:", err);
        }
      }
      
      // Prepare payload for the edge function
      const payload: {
        agent: any;
        messages: ChatMessage[];
        conversationId: string;
        isPublic: boolean;
        rules: any[];
        knowledgeItems: any[];
        agentChatUser: AgentChatUser | null;
        previousResponseId?: string | null;
      } = {
        agent: agentWithOrg,
        messages: [...chatMessages, userMessage],
        conversationId: currentConversationId as string,
        isPublic: isPublic,
        rules: rules || [],
        knowledgeItems: knowledgeItems || [],
        agentChatUser: currentAgentChatUser
      };
      
      // Only add previousResponseId if it's a valid OpenAI response ID
      if (previousResponseId && previousResponseId.startsWith('resp_')) {
        payload.previousResponseId = previousResponseId;
      } else if (previousResponseId) {
        console.log('Not using previous response ID as it is not a valid OpenAI response ID:', previousResponseId);
      }
      
      console.log(`Sending chat request with payload:`, {
        ...payload,
        messages: `[${payload.messages.length} messages]` // To avoid huge logs
      });
      
      // Call the edge function
      const { data, error } = await supabase.functions.invoke('chat-with-agent', {
        body: payload
      });
      
      if (error) {
        console.error("Edge function error:", error);
        throw error;
      }
      
      if (!data || !data.response) {
        console.error("Invalid response from edge function:", data);
        throw new Error("Received invalid response from assistant");
      }
      
      console.log("Received response from edge function:", {
        ...data,
        response: data.response.substring(0, 100) + "..." // Truncate for logs
      });
      
      // Process response
      const markdownContent = data.response;
      
      // Create the agent response with the correct type definition
      const agentResponse: ChatMessage = {
        type: 'agent',
        content: markdownContent,
        timestamp: new Date().toISOString(),
        rawContent: markdownContent
      };
      
      // Update chat messages state - now we only add the agent response
      // since the user message was already added at the beginning
      setChatMessages([...chatMessages, userMessage, agentResponse]);
      
      // Insert the assistant's response into the database
      const { data: msgData } = await supabase.from('messages').insert({
        conversation_id: currentConversationId,
        content: data.response,
        role: 'assistant',
        openai_message_id: data.responseId
      }).select();
      
      // Store the response ID for future interactions
      if (data.responseId) {
        setPreviousResponseId(data.responseId);
        console.log("Stored response ID for future interactions:", data.responseId);
      }
      
      if (data.usage) {
        console.log("OpenAI API usage:", data.usage);
      }
      
      // Update conversation state if it was closed by the AI
      if (data.conversationState === 'completed') {
        setConversationState('completed');
        console.log("Conversation has been marked as completed by the AI");
      }
      
      // Set first interaction to false only after successfully sending a message
      if (setIsFirstInteraction) {
        console.log("Setting isFirstInteraction to false after successful message exchange");
        setIsFirstInteraction(false);
      }
      
    } catch (error: any) {
      console.error("Error calling OpenAI:", error);
      
      const errorMessage = error.message || "Failed to get a response from the AI service.";
      
      if (onError) {
        onError(errorMessage);
      } else {
        toast({
          variant: "destructive",
          title: "Error getting response",
          description: errorMessage
        });
      }
      
      // Still provide feedback to the user in the chat
      setChatMessages([...chatMessages, userMessage, {
        type: 'system',
        content: "I'm sorry, I encountered an error while processing your request. Please try again later.",
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    handleSendMessage,
    conversationState
  };
};
