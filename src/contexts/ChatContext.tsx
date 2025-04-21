import React, { ReactNode, useState, useEffect, useCallback } from "react";
import { ChatMessage, AgentChatUser, ConversationState } from "@/components/agent/chat/types";
import useFetchConversation from "@/hooks/chat/useFetchConversation";
import { useSendMessage } from "@/hooks/chat/useSendMessage";
import { useAgentChatUser } from "@/hooks/chat/useAgentChatUser";
import { useAuth } from "@/contexts/AuthContext";
import { ChatContext as ImportedChatContext, ChatContextType } from '@/hooks/useChatContext';
import { useToast } from "@/hooks/use-toast";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { useConversationAutoClose } from "@/hooks/chat/useConversationAutoClose";
import { useConversationClosing } from "@/hooks/chat/useConversationClosing";
import { useConversationState } from "@/hooks/chat/useConversationState";
import { useMessageSending } from "@/hooks/chat/useMessageSending";
import { saveUserMessage, saveAssistantMessage, saveSystemMessage } from "@/services/messages";
import { Tables } from "@/types/database.types";

interface ChatProviderProps {
  agent: Tables<"agents">;
  organization?: Tables<"organizations">;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  textColor?: string;
  userInfo?: { name?: string; email?: string } | null;
  children: ReactNode;
}

export const ChatProvider = ({
  agent,
  organization,
  isPublic = false,
  onError,
  brandColor = "#060520",
  textColor = "#ffffff",
  userInfo = null,
  children,
}: ChatProviderProps) => {

  const { user } = useAuth();
  const { agentChatUser, setAgentChatUser } = useAgentChatUser(isPublic, userInfo);
  const { toast } = useToast();

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [previousResponseId, setPreviousResponseId] = useState<string | null>(null);
  const [isFirstInteraction, setIsFirstInteraction] = useState(true);
  const [hasDisplayedWelcome, setHasDisplayedWelcome] = useState(false);

  const {
    conversationId: initialConversationId,
    initialMessages,
    previousResponseId: initialPrevResponseId,
    isLoading: isFetchLoading,
    error: fetchError
  } = useFetchConversation(null, agent?.id);

  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);

  const { createConversationIfNeeded } = useMessageSending(
    agent, organization, conversationId, setConversationId,
    agentChatUser, setAgentChatUser, isPublic
  );

  const { conversationState, setConversationState, handleConversationCompletion } = useConversationState(
    agent,
    chatMessages,
    setChatMessages
  );

  const { mutate: sendMessageMutate, isPending: isSendLoading } = useSendMessage();

  useEffect(() => {
    if (initialConversationId) setConversationId(initialConversationId);
    if (initialMessages.length > 0) setChatMessages(initialMessages);
    if (initialPrevResponseId) setPreviousResponseId(initialPrevResponseId);
    if (initialMessages.length > 0) setIsFirstInteraction(false);
  }, [initialConversationId, initialMessages, initialPrevResponseId]);

  useEffect(() => {
    if (fetchError && onError) {
      onError(fetchError);
    }
  }, [fetchError, onError]);

  const handleSendMessage = useCallback(async (messageText: string) => {
    if (!messageText.trim() || isSendLoading) return;

    let currentConversationId = conversationId;

    if (!currentConversationId) {
      try {
        currentConversationId = await createConversationIfNeeded();
        if (!currentConversationId) throw new Error("Failed to init conversation.");
        setConversationId(currentConversationId);
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred";
        toast({ variant: "destructive", title: "Error", description: errorMessage });
        return;
      }
    }

    const userMessage: ChatMessage = {
      type: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };
    setChatMessages(prev => [...prev, userMessage]);

    // Save user message to database
    try {
      await saveUserMessage(currentConversationId, messageText);
    } catch (saveErr) {
      console.error("Failed to save user message to database:", saveErr);
      // Continue with the conversation even if saving fails
    }

    sendMessageMutate({
      agent,
      organization,
      isPublic,
      chatMessages,
      newMessageText: messageText,
      conversationId: currentConversationId,
      previousResponseId,
      agentChatUser
    }, {
      onSuccess: async (data) => {
        const assistantMessage: ChatMessage = {
          type: 'agent',
          content: data.response,
          timestamp: new Date().toISOString(),
        };
        setChatMessages(prev => [...prev, assistantMessage]);
        setPreviousResponseId(data.responseId);

        // Save assistant message to database
        try {
          await saveAssistantMessage(currentConversationId, data.response, data.responseId);
        } catch (saveErr) {
          console.error("Failed to save assistant message to database:", saveErr);
          // Continue with the conversation even if saving fails
        }

        if (data.conversationState === 'completed') {
          handleConversationCompletion(currentConversationId ?? '');
        }
        if (setIsFirstInteraction) setIsFirstInteraction(false);
      },
      onError: async (err) => {
        setChatMessages(prev => prev.slice(0, -1));

        // Add error message as system message
        const errorMessage = err.message || "An error occurred";
        const systemErrorMsg: ChatMessage = {
          type: 'system',
          content: `Error: ${errorMessage}`,
          timestamp: new Date().toISOString()
        };
        setChatMessages(prev => [...prev, systemErrorMsg]);

        // Save system error message to database
        try {
          await saveSystemMessage(currentConversationId, `Error: ${errorMessage}`);
        } catch (saveErr) {
          console.error("Failed to save error message to database:", saveErr);
        }

        toast({ variant: "destructive", title: "Error", description: err.message });
      }
    });
  }, [
    agent, organization, isPublic, chatMessages, conversationId, previousResponseId,
    agentChatUser, isSendLoading, createConversationIfNeeded, sendMessageMutate,
    setPreviousResponseId, setIsFirstInteraction, handleConversationCompletion, setChatMessages, toast, setConversationId
  ]);

  const { canResetConversation, handleResetConversation } = useConversationReset(
    agent, isPublic, isSendLoading || isFetchLoading, chatMessages, setChatMessages,
    conversationId, setConversationId, setPreviousResponseId
  );

  useConversationAutoClose({
    messages: chatMessages,
    conversationId,
    conversationState,
    setConversationState
  });

  const { handleCloseConversation } = useConversationClosing(
    conversationId,
    setChatMessages,
    setConversationState,
    agent.id,
    onError
  );

  const isLoading = isFetchLoading || isSendLoading;

  useEffect(() => {
    if (
      !hasDisplayedWelcome &&
      !isFetchLoading &&
      chatMessages.length === 0 &&
      agent?.welcome_message &&
      ((isPublic && agentChatUser) || !isPublic)
    ) {
      setHasDisplayedWelcome(true);
      const welcomeMsg: ChatMessage = {
        type: 'agent',
        content: agent.welcome_message,
        timestamp: new Date().toISOString()
      };
      setChatMessages([welcomeMsg]);
      setIsFirstInteraction(false);

      // If we have a conversation ID, save the welcome message to the database
      if (conversationId) {
        // Save welcome message as an assistant message
        saveAssistantMessage(conversationId, agent.welcome_message)
          .catch(error => {
            console.error("Failed to save welcome message to database:", error);
          });
      } else if (isPublic && agentChatUser?.id) {
        // For public chats with a known user ID, create a conversation first
        console.log("Creating conversation for welcome message with agent chat user:", agentChatUser.id);
        createConversationIfNeeded().then(newConversationId => {
          if (newConversationId) {
            setConversationId(newConversationId);
            saveAssistantMessage(newConversationId, agent.welcome_message)
              .catch(error => {
                console.error("Failed to save welcome message to database:", error);
              });
          }
        }).catch(error => {
          console.error("Failed to create conversation for welcome message:", error);
        });
      } else {
        // If no conversation ID yet, create one and then save the message
        createConversationIfNeeded().then(newConversationId => {
          if (newConversationId) {
            setConversationId(newConversationId);
            saveAssistantMessage(newConversationId, agent.welcome_message)
              .catch(error => {
                console.error("Failed to save welcome message to database:", error);
              });
          }
        }).catch(error => {
          console.error("Failed to create conversation for welcome message:", error);
        });
      }
    }
  }, [
    hasDisplayedWelcome, isFetchLoading, chatMessages.length, agent,
    isPublic, agentChatUser, setChatMessages, setIsFirstInteraction,
    conversationId, createConversationIfNeeded, setConversationId
  ]);

  React.useEffect(() => {
    console.log("ChatContext state:", {
      isFirstInteraction,
      userInfo: userInfo ? 'provided' : 'not provided',
      agentChatUser: agentChatUser ? agentChatUser.id : 'not set',
      conversationId,
      messageCount: chatMessages.length,
      hasDisplayedWelcome,
      agentWelcomeMessage: agent?.welcome_message ? 'set' : 'not set',
      conversationState
    });
  }, [isFirstInteraction, userInfo, agentChatUser, conversationId, chatMessages.length, hasDisplayedWelcome, agent, conversationState]);

  const [debugMode, setDebugMode] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const debug = localStorage.getItem('debug') === 'true';
      setDebugMode(debug);
    }
  }, []);

  const effectiveBrandColor = organization?.brand_color || brandColor || "#060520";

  const contextValue: ChatContextType = {
    agent,
    organization,
    isPublic,
    agentChatUser,
    chatMessages,
    setChatMessages,
    isLoading,
    handleSendMessage,
    conversationId,
    setConversationId,
    conversationState,
    setConversationState,
    handleResetConversation,
    handleCloseConversation,
    isFirstInteraction,
    setIsFirstInteraction,
    previousResponseId,
    canResetConversation,
    brandColor: effectiveBrandColor,
    textColor,
    debugMode
  };

  return (
    <ImportedChatContext.Provider value={contextValue}>
      {children}
    </ImportedChatContext.Provider>
  );
};
