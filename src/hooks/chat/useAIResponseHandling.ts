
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
    console.log("Processing AI response data:", {
      hasResponse: !!data.response,
      responseType: typeof data.response,
      responseLength: data.response ? data.response.length : 0,
      responseId: data.responseId || 'none',
      hasConversationState: 'conversationState' in data,
      conversationState: data.conversationState || 'unknown',
      fullData: JSON.stringify(data)  // Log the entire response for debugging
    });
    
    if (!data) {
      console.error("Invalid response from edge function: No data received");
      throw new Error("Received invalid response from assistant");
    }
    
    // Process response
    const markdownContent = data.response;
    
    if (!markdownContent) {
      console.error("No response content in the data. Full data:", JSON.stringify(data));
      throw new Error("Received invalid response from assistant");
    }
    
    console.log("Received markdown content:", markdownContent.substring(0, 50) + "...");
    
    // Create the agent response with the correct type definition
    const agentResponse: ChatMessage = {
      type: 'agent',
      content: markdownContent,
      timestamp: new Date().toISOString(),
      rawContent: markdownContent
    };
    
    console.log("Created agent response object, updating chat messages");
    
    // Update chat messages state - now we only add the agent response
    // since the user message was already added at the beginning
    setChatMessages([...chatMessages, userMessage, agentResponse]);
    
    // Insert the assistant's response into the database
    console.log("Saving assistant response to database");
    const { data: msgData, error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      content: data.response,
      role: 'assistant',
      openai_message_id: data.responseId
    }).select();
    
    if (error) {
      console.error("Error saving assistant message to database:", error);
    } else {
      console.log("Assistant message saved successfully:", msgData);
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
