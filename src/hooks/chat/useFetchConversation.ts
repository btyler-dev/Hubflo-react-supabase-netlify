
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ChatMessage, ConversationState } from "@/components/agent/chat/types";

interface Conversation {
  id: string;
  agent_id: string;
  created_at: string;
  updated_at: string;
  state: ConversationState;
  summary: string | null;
  user_id: string | null;
  agent_chat_user_id: string | null;
  messages: Array<{
    id: string;
    role: string;
    content: string;
    created_at: string;
    metadata?: { responseId?: string } | null;
  }>;
  agent: any;
  responseId?: string | null;
}

interface UseFetchConversationResult {
  conversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
  conversationId: string | null;
  initialMessages: ChatMessage[];
  previousResponseId: string | null;
}

const useFetchConversation = (
  conversationId: string | null,
  agentId?: string
): UseFetchConversationResult => {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [initialMessages, setInitialMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);

  const fetchConversation = async () => {
    if (!conversationId) {
      setError("Conversation ID is required");
      return null;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const { data: conversationData, error: fetchError } = await supabase
        .from("conversations")
        .select("*, messages(id, role, content, created_at, metadata), agent:agent_id(*)")
        .eq("id", conversationId)
        .order("created_at", { referencedTable: "messages", ascending: true })
        .single();

      if (fetchError) {
        setError(fetchError.message);
        setIsLoading(false);
        return null;
      }

      if (!conversationData) {
        setError("Conversation not found");
        setIsLoading(false);
        return null;
      }

      // Extract the response ID from the last assistant message if available
      let responseId = null;
      const messages: ChatMessage[] = [];
      
      if (conversationData.messages && Array.isArray(conversationData.messages)) {
        // Convert database messages to ChatMessage format
        conversationData.messages.forEach((msg: any) => {
          if (msg.role && typeof msg.content === 'string') {
            messages.push({
              type: msg.role === 'user' ? 'user' : 'agent',
              content: msg.content,
              timestamp: msg.created_at || new Date().toISOString()
            });
          }
        });
        
        // Find last assistant message to get responseId
        const lastAssistantMessage = [...conversationData.messages]
          .filter((m: any) => m.role === "assistant")
          .pop();
          
        if (lastAssistantMessage?.metadata?.responseId) {
          responseId = lastAssistantMessage.metadata.responseId;
        }
      }

      // Ensure state is of type ConversationState
      const state: ConversationState = 
        conversationData.state === 'completed' ? 'completed' : 'open';
      
      // Add responseId to the conversation data
      const enrichedConversation = {
        ...conversationData,
        state,
        responseId
      } as Conversation;

      setConversation(enrichedConversation);
      setInitialMessages(messages);
      setPreviousResponseId(responseId);
      setIsLoading(false);
      return enrichedConversation;
    } catch (error) {
      console.error("Error fetching conversation:", error);
      setError("Failed to load conversation");
      setIsLoading(false);
      return null;
    }
  };

  useEffect(() => {
    if (conversationId) {
      fetchConversation();
    }
  }, [conversationId]);

  return { 
    conversation, 
    isLoading, 
    error, 
    conversationId, 
    initialMessages, 
    previousResponseId 
  };
};

export default useFetchConversation;
