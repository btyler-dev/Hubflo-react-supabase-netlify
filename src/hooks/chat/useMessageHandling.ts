import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage, AgentChatUser } from '@/components/agent/chat/types';
import { useMessageSending } from './useMessageSending';
import { useDataFetching } from './useDataFetching';
import { useConversationState } from './useConversationState';
import { useAIResponseHandling } from './useAIResponseHandling';
import { supabase } from '@/integrations/supabase/client';

// Define the edge function name as a constant for easy switching
// TODO: Deploy chat-with-agent-v2 function and then change this back
// Run ./deploy-edge-function.sh when Docker is available
const EDGE_FUNCTION_NAME = 'chat-with-agent'; // Temporarily using old function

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
  const { toast } = useToast();
  const { createConversationIfNeeded, saveUserMessage } = useMessageSending(
    agent,
    organization,
    conversationId,
    setConversationId,
    agentChatUser,
    setAgentChatUser,
    isPublic
  );
  const { fetchOrganizationData } = useDataFetching();
  const { conversationState, setConversationState, handleConversationCompletion } = useConversationState(
    agent,
    chatMessages,
    setChatMessages
  );
  const { processAIResponse } = useAIResponseHandling(setChatMessages, setPreviousResponseId);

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
    
    try {
      // Create conversation if needed
      if (!currentConversationId) {
        try {
          currentConversationId = await createConversationIfNeeded();
          
          // If we still don't have a valid conversation ID, something went wrong
          if (!currentConversationId) {
            throw new Error("Failed to create conversation");
          }
        } catch (error: any) {
          console.error("Error creating conversation:", error);
          handleError(error.message || "Failed to create conversation. Please try again.");
          return;
        }
      }
      
      // If we still don't have a chat user for public chat, we can't proceed
      if (isPublic && !agentChatUser) {
        handleError("Please provide your contact information before starting the chat.");
        return;
      }
      
      // Save user message to database
      await saveUserMessage(currentConversationId, messageText);
      
      // Fetch organization data (rules and knowledge items)
      const { rules, knowledgeItems } = await fetchOrganizationData(organization?.id);
      
      // Get the agent with organization data if not already included
      let agentWithOrg = agent;
      if (organization && !agent.organization) {
        agentWithOrg = {
          ...agent,
          organization: organization
        };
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
        conversationId: currentConversationId,
        isPublic: isPublic,
        rules: rules || [],
        knowledgeItems: knowledgeItems || [],
        agentChatUser: agentChatUser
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
      
      // Call the edge function with the new name
      const { data, error } = await supabase.functions.invoke(EDGE_FUNCTION_NAME, {
        body: payload
      });
      
      if (error) {
        console.error("Edge function error:", error);
        throw error;
      }
      
      // Process AI response
      const responseData = await processAIResponse(data, currentConversationId, userMessage, chatMessages);
      
      // Handle conversation state changes
      if (responseData.conversationState === 'completed') {
        await handleConversationCompletion(currentConversationId);
      }
      
      // Set first interaction to false only after successfully sending a message
      if (setIsFirstInteraction) {
        console.log("Setting isFirstInteraction to false after successful message exchange");
        setIsFirstInteraction(false);
      }
      
    } catch (error: any) {
      console.error("Error calling OpenAI:", error);
      handleError(error.message || "Failed to get a response from the AI service.");
      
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
  
  const handleError = (errorMessage: string) => {
    if (onError) {
      onError(errorMessage);
    } else {
      toast({
        variant: "destructive",
        title: "Error getting response",
        description: errorMessage
      });
    }
    setIsLoading(false);
  };

  return {
    isLoading,
    handleSendMessage,
    conversationState,
    setConversationState
  };
};
