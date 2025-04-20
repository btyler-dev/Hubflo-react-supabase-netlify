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

        // Get Supabase URL - using the one from the client which is already initialized
        const supabaseUrl =
          import.meta.env.VITE_SUPABASE_URL ||
          "https://gvaimfxjrywshlnkxrbi.supabase.co";

        // Call Supabase Edge Function to send message to agent
        const functionUrl = `${supabaseUrl}/functions/v1/chat-with-agent`;

        console.log("Calling edge function at:", functionUrl, {
          agent_id: agent.id,
          is_public: isPublic,
          conversation_id: conversationIdToUse,
        });

        // Prepare the payload for the Edge Function
        const requestBody = {
          agent: agent,
          messages: [...chatMessages, userMessage],
          conversationId: conversationIdToUse,
          isPublic: isPublic,
        };

        console.log("Sending request with payload:", requestBody);

        const functionResponse = await fetch(functionUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: isPublic
              ? `Bearer ${
                  import.meta.env.VITE_SUPABASE_ANON_KEY ||
                  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2YWltZnhqcnl3c2hsbmt4cmJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDMxOTYzODksImV4cCI6MjA1ODc3MjM4OX0.FU12ibgIIk0uG3u3oXDFl43Rn4nuzV1xWEozT7CQcNg"
                }`
              : `Bearer ${
                  (
                    await supabase.auth.getSession()
                  ).data.session?.access_token
                }`,
          },
          body: JSON.stringify(requestBody),
        });

        // Check for HTTP errors first
        if (!functionResponse.ok) {
          console.error(
            "Edge function HTTP error:",
            functionResponse.status,
            functionResponse.statusText
          );
          throw new Error(
            `Error from API: ${functionResponse.statusText} (${functionResponse.status})`
          );
        }

        // Parse response as text first for debugging
        const responseText = await functionResponse.text();
        console.log("Edge function raw response:", responseText);

        // Try to parse the response as JSON
        let data;
        try {
          // Only try to parse if there's actually content
          if (responseText && responseText.trim()) {
            data = JSON.parse(responseText);
          } else {
            throw new Error("Empty response received from the server");
          }
        } catch (parseError) {
          console.error("Failed to parse response as JSON:", parseError);
          throw new Error(
            `Invalid response format: ${responseText.substring(0, 100)}...`
          );
        }

        // Check for API errors in the response body
        if (data && data.error) {
          console.error(
            "Edge function returned error:",
            data.error,
            data.details || "No details"
          );
          throw new Error(data.error);
        }

        if (!data || !data.response) {
          throw new Error("No valid response data received from the server");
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
        const errorMessage =
          error.message || "Failed to get a response from the AI";

        if (onError) {
          onError(errorMessage);
        } else {
          toast({
            variant: "destructive",
            title: "Chat Error",
            description: errorMessage,
          });
        }

        // Add error message to chat as system message
        const errorNotification: ChatMessage = {
          type: "system",
          content: `Error: ${errorMessage}`,
          timestamp: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, errorNotification]);
      } finally {
        setIsLoading(false);
      }
    },
    [conversationId, isLoading, agent, isPublic, toast, onError, chatMessages]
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
