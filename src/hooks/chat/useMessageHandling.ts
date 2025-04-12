
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { ChatMessage, AgentChatUser } from '@/components/agent/chat/types';
import { useMessageSending } from './useMessageSending';
import { useDataFetching } from './useDataFetching';
import { useConversationState } from './useConversationState';
import { useAIResponseHandling } from './useAIResponseHandling';
import { supabase } from '@/integrations/supabase/client';

// Define the edge function name as a constant for easy switching
// Only using the Responses API edge function (chat completions API is deprecated)
const EDGE_FUNCTION_NAME = 'chat-with-agent-v2';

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
    
    console.log("Starting to process message:", messageText);
    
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
      console.log("Current conversation state:", { 
        conversationId: currentConversationId, 
        isPublic, 
        agentChatUser: agentChatUser?.id 
      });
      
      // Create conversation if needed
      if (!currentConversationId) {
        try {
          console.log("No conversation ID, creating new conversation");
          currentConversationId = await createConversationIfNeeded();
          
          // If we still don't have a valid conversation ID, something went wrong
          if (!currentConversationId) {
            throw new Error("Failed to create conversation");
          }
          
          console.log("Created new conversation with ID:", currentConversationId);
        } catch (error: any) {
          console.error("Error creating conversation:", error);
          handleError(error.message || "Failed to create conversation. Please try again.");
          return;
        }
      }
      
      // If we still don't have a chat user for public chat, we can't proceed
      if (isPublic && !agentChatUser) {
        console.error("Public chat requires user info but none provided");
        handleError("Please provide your contact information before starting the chat.");
        return;
      }
      
      // Save user message to database
      console.log("Saving user message to database for conversation:", currentConversationId);
      await saveUserMessage(currentConversationId, messageText);
      
      // Fetch organization data (rules and knowledge items)
      console.log("Fetching organization data for:", organization?.id);
      const { rules, knowledgeItems } = await fetchOrganizationData(organization?.id);
      
      console.log("Fetched organization data:", {
        rulesCount: rules?.length || 0,
        knowledgeItemsCount: knowledgeItems?.length || 0
      });
      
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
        console.log("Using previous response ID:", previousResponseId);
      } else if (previousResponseId) {
        console.log('Not using previous response ID as it is not a valid OpenAI response ID:', previousResponseId);
      }
      
      console.log(`Sending chat request to edge function '${EDGE_FUNCTION_NAME}'`);
      console.log("Request payload:", {
        agentId: payload.agent.id,
        messageCount: payload.messages.length,
        conversationId: payload.conversationId,
        isPublic: payload.isPublic,
        hasPreviousResponseId: !!payload.previousResponseId
      });
      
      // Call the edge function
      const startTime = Date.now();
      const { data, error } = await supabase.functions.invoke(EDGE_FUNCTION_NAME, {
        body: payload
      });
      const endTime = Date.now();
      
      console.log(`Edge function response received in ${endTime - startTime}ms`);
      
      if (error) {
        console.error("Edge function error:", error);
        console.error("Error details:", {
          message: error.message,
          name: error.name,
          context: error.context
        });
        throw new Error(`Edge function error: ${error.message}`);
      }
      
      console.log("Edge function response data:", {
        hasData: !!data,
        responseLength: data?.response?.length || 0,
        responseId: data?.responseId || 'none',
        conversationState: data?.conversationState || 'unknown',
        usage: data?.usage ? 'present' : 'not present'
      });
      
      if (!data || !data.response) {
        console.error("Invalid response from edge function:", data);
        throw new Error("Received empty or invalid response from assistant");
      }
      
      // Process AI response
      console.log("Processing AI response...");
      const responseData = await processAIResponse(data, currentConversationId, userMessage, chatMessages);
      
      // Handle conversation state changes
      if (responseData.conversationState === 'completed') {
        console.log("Conversation marked as completed, updating state");
        await handleConversationCompletion(currentConversationId);
      }
      
      // Set first interaction to false only after successfully sending a message
      if (setIsFirstInteraction) {
        console.log("Setting isFirstInteraction to false after successful message exchange");
        setIsFirstInteraction(false);
      }
      
      console.log("Message handling complete, response added to chat");
      
    } catch (error: any) {
      console.error("Error in message handling:", error);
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
    console.error("Error in chat:", errorMessage);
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
