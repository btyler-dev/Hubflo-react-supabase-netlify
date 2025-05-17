import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChatMessage, AgentChatUser } from "@/components/agent/chat/types";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/types/database.types";
import { useDataFetching } from "./useDataFetching"; // To fetch rules/knowledge

const EDGE_FUNCTION_NAME = "chat-with-agent";

interface SendMessageVariables {
  agent: Tables<"agents">;
  organization: Tables<"organizations">;
  isPublic: boolean;
  chatMessages: ChatMessage[]; // Current messages for context
  newMessageText: string;
  conversationId: string; // Must have a conversation ID before sending
  previousResponseId: string | null;
  agentChatUser: AgentChatUser | null;
}

interface SendMessageResponse {
  response: string;
  conversation_id: string;
  responseId: string;
  usage: Tables<"agent_usage_stats">;
  conversationState: "open" | "completed";
  calendly?: {
    tool_call_id: string;
    response_id: string;
    button_text: string;
  } | null;
}

// Type for the context returned by onMutate
interface OptimisticUpdateContext {
  previousMessages: ChatMessage[];
}

// Move this outside the function
export function useSendMessage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { fetchOrganizationData } = useDataFetching(); // Move this here

  const sendMessageToEdgeFunction = async (
    variables: SendMessageVariables
  ): Promise<SendMessageResponse> => {
    const {
      agent,
      organization,
      isPublic,
      chatMessages,
      newMessageText,
      conversationId,
      previousResponseId,
      agentChatUser,
    } = variables;

    console.log(
      `[RQ Mutate] Sending message for conversation: ${conversationId}`
    );

    const userMessage: ChatMessage = {
      type: "user",
      content: newMessageText,
      timestamp: new Date().toISOString(),
    };

    // Use the function we got from the hook
    const { rules, knowledgeItems } = await fetchOrganizationData(
      organization?.id
    );

    let agentWithOrg = agent;
    if (organization && !agent.organization_id) {
      agentWithOrg = { ...agent, organization_id: organization.id };
    }

    // Prepare payload for the edge function
    const payload = {
      agent: agentWithOrg,
      messages: [...chatMessages, userMessage], // Include the new user message
      conversationId: conversationId,
      isPublic: isPublic,
      rules: rules || [],
      knowledgeItems: knowledgeItems || [],
      agentChatUser: agentChatUser,
      previousResponseId: previousResponseId?.startsWith("resp_")
        ? previousResponseId
        : null,
    };

    console.log(`[RQ Mutate] Calling edge function '${EDGE_FUNCTION_NAME}'`);
    const { data, error } =
      await supabase.functions.invoke<SendMessageResponse>(EDGE_FUNCTION_NAME, {
        body: payload,
      });

    if (error) {
      console.error("[RQ Mutate] Edge function error:", error);
      throw new Error(error.message || "Failed to get response from assistant");
    }
    if (!data || !data.response) {
      console.error("[RQ Mutate] Invalid response from edge function:", data);
      throw new Error("Received empty or invalid response from assistant");
    }

    console.log("[RQ Mutate] Edge function success:", data);
    return data;
  };

  return useMutation<
    SendMessageResponse,
    Error,
    SendMessageVariables,
    OptimisticUpdateContext
  >({
    mutationFn: sendMessageToEdgeFunction,

    // Optimistic Update Logic
    onMutate: async (
      variables: SendMessageVariables
    ): Promise<OptimisticUpdateContext> => {
      const { conversationId, newMessageText } = variables;
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({
        queryKey: ["conversation", conversationId],
      }); // Adjust query key if needed

      // Snapshot the previous value
      const previousMessages =
        queryClient.getQueryData<ChatMessage[]>([
          "chatMessages",
          conversationId,
        ]) ?? [];

      // Optimistically update to the new value
      const optimisticUserMessage: ChatMessage = {
        type: "user",
        content: newMessageText,
        timestamp: new Date().toISOString(),
      };

      queryClient.setQueryData<ChatMessage[]>(
        ["chatMessages", conversationId],
        (old = []) => [...old, optimisticUserMessage]
      );

      console.log("[RQ Optimistic] Added user message:", optimisticUserMessage);

      // Return a context object with the snapshotted value
      return { previousMessages };
    },

    // On success, add the actual AI response
    onSuccess: (data, variables, context) => {
      const { conversationId } = variables;
      const assistantMessage: ChatMessage = {
        type: "agent",
        content: data.response,
        timestamp: new Date().toISOString(),
        // We might want to store the raw response/ID here if needed later
      };

      queryClient.setQueryData<ChatMessage[]>(
        ["chatMessages", conversationId],
        (old = []) => [
          ...old, // This should include the optimistic user message
          assistantMessage,
        ]
      );

      // Potentially update previousResponseId state elsewhere if needed
      // setPreviousResponseId(data.responseId); <--- This needs to be handled in the component using the context

      console.log("[RQ Success] Added agent message:", assistantMessage);
      // Optionally invalidate conversation query if needed, but usually adding messages is enough
      // queryClient.invalidateQueries({ queryKey: ['conversation', conversationId] });
    },

    // If the mutation fails, use the context returned from onMutate to roll back
    onError: (error, variables, context) => {
      const { conversationId } = variables;
      console.error("[RQ Error] Rolling back optimistic update:", error);
      if (context?.previousMessages) {
        queryClient.setQueryData<ChatMessage[]>(
          ["chatMessages", conversationId],
          context.previousMessages
        );
      }
      toast({
        variant: "destructive",
        title: "Error Sending Message",
        description: error.message || "Failed to get response from AI.",
      });
    },

    // Always refetch after error or success:
    // onSettled: (data, error, variables) => {
    //   const { conversationId } = variables;
    //   queryClient.invalidateQueries({ queryKey: ['chatMessages', conversationId] });
    // }
  });
}
