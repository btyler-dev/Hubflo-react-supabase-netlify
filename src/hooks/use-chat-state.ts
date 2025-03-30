
import { useState, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import { ChatMessage } from "@/components/agent/chat/types";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export const useChatState = (
  agent: any,
  organization?: any,
  isPublic = false,
  onError?: (message: string) => void
) => {
  const [message, setMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const { toast } = useToast();

  const canResetConversation = chatMessages.length > 0;

  const handleSendMessage = useCallback(
    async (messageText: string) => {
      if (isLoading || !messageText.trim()) return;

      // Add user message to the chat
      const userMessage: ChatMessage = {
        type: "user",
        content: messageText,
        timestamp: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        let conversationIdToUse = conversationId;

        if (!conversationIdToUse) {
          conversationIdToUse = uuidv4();
          setConversationId(conversationIdToUse);
        }

        // Call Supabase Edge Function to send message to agent
        const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-with-agent`;
        
        console.log("Calling edge function at:", functionUrl, {
          agent_id: agent.id,
          is_public: isPublic,
          conversation_id: conversationIdToUse
        });
        
        const functionResponse = await fetch(functionUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: isPublic 
              ? `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` 
              : `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          },
          body: JSON.stringify({
            agent_id: agent.id,
            message: messageText,
            conversation_id: conversationIdToUse,
            is_public: isPublic,
          }),
        });

        // Parse response as text first for debugging
        const responseText = await functionResponse.text();
        console.log("Edge function raw response:", responseText);
        
        // Try to parse the response as JSON
        let data;
        try {
          data = JSON.parse(responseText);
        } catch (parseError) {
          console.error("Failed to parse response as JSON:", parseError);
          throw new Error(`Invalid response format: ${responseText.substring(0, 100)}...`);
        }
        
        // Check for HTTP errors
        if (!functionResponse.ok) {
          console.error("Edge function HTTP error:", functionResponse.status, functionResponse.statusText);
          throw new Error(`Error from API: ${data.error || functionResponse.statusText}`);
        }
        
        // Check for API errors in the response body
        if (data.error) {
          console.error("Edge function returned error:", data.error, data.details || 'No details');
          throw new Error(data.error);
        }

        // Add assistant's response to the chat
        const assistantMessage: ChatMessage = {
          type: "agent",
          content: data.response,
          timestamp: new Date().toISOString(),
        };

        setChatMessages((prev) => [...prev, assistantMessage]);
      } catch (error: any) {
        console.error("Error in chat:", error);
        const errorMessage = error.message || "Failed to get a response from the AI";
        
        if (onError) {
          onError(errorMessage);
        } else {
          toast({
            variant: "destructive",
            title: "Chat Error",
            description: errorMessage,
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [conversationId, isLoading, agent, isPublic, toast, onError]
  );

  const handleResetConversation = useCallback(async () => {
    // Generate a new conversation ID
    setConversationId(null);
    setChatMessages([]);
  }, []);

  return {
    message,
    setMessage,
    chatMessages,
    isLoading,
    conversationId,
    canResetConversation,
    handleSendMessage,
    handleResetConversation,
  };
};
