
import { supabase } from '@/integrations/supabase/client';
import { ChatMessage } from '@/components/agent/chat/types';

export const useAIResponseHandling = (
  setChatMessages: (messages: ChatMessage[]) => void,
  setPreviousResponseId: (id: string | null) => void,
) => {
  
  const processAIResponse = async (
    data: any, 
    conversationId: string,
    userMessage: ChatMessage,
    chatMessages: ChatMessage[]
  ) => {
    // More detailed logging to help debug the response structure
    console.log("Full response data from edge function:", data);
    
    if (!data) {
      console.error("Invalid response from edge function: No data received");
      throw new Error("Received invalid response from assistant");
    }
    
    // Check what type of content we got back
    console.log("Response data type:", typeof data);
    console.log("Response has property 'response':", data.hasOwnProperty('response'));
    console.log("Response has property 'output':", data.hasOwnProperty('output'));
    
    // Process response
    const markdownContent = data.response;
    
    if (!markdownContent) {
      console.error("No response content in the data. Full data:", data);
      throw new Error("Received invalid response from assistant");
    }
    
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
    const { data: msgData, error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      content: data.response,
      role: 'assistant',
      openai_message_id: data.responseId
    }).select();
    
    if (error) {
      console.error("Error saving assistant message to database:", error);
    }
    
    // Store the response ID for future interactions
    if (data.responseId) {
      setPreviousResponseId(data.responseId);
      console.log("Stored response ID for future interactions:", data.responseId);
    }
    
    if (data.usage) {
      console.log("OpenAI API usage:", data.usage);
    }
    
    return data;
  };
  
  return {
    processAIResponse
  };
};
