import React, { ReactNode, useState, useEffect, useCallback } from "react";
import { ChatMessage, AgentChatUser, ConversationState } from "@/components/agent/chat/types";
import { useFetchConversation } from "@/hooks/chat/useFetchConversation";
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

interface ChatProviderProps {
  agent: any;
  organization?: any;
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
  } = useFetchConversation(agent, user, agentChatUser, isPublic);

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
      onError("Failed to load conversation: " + fetchError.message);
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
      } catch (err: any) { 
        toast({ variant: "destructive", title: "Error", description: err.message });
        return; 
      }
    }

    const userMessage: ChatMessage = {
      type: 'user',
      content: messageText,
      timestamp: new Date().toISOString()
    };
    setChatMessages(prev => [...prev, userMessage]);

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
      onSuccess: (data) => {
        const assistantMessage: ChatMessage = {
          type: 'agent',
          content: data.response,
          timestamp: new Date().toISOString(),
        };
        setChatMessages(prev => [...prev, assistantMessage]);
        setPreviousResponseId(data.responseId);
        if (data.conversationState === 'completed') {
           handleConversationCompletion(currentConversationId ?? '');
        }
        if (setIsFirstInteraction) setIsFirstInteraction(false);
      },
      onError: (err) => {
        setChatMessages(prev => prev.slice(0, -1)); 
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
  
  useConversationAutoClose(conversationId, conversationState === 'open');
  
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
    }
  }, [
    hasDisplayedWelcome, isFetchLoading, chatMessages.length, agent, 
    isPublic, agentChatUser, setChatMessages, setIsFirstInteraction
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

  const debugMode = import.meta.env.DEV && localStorage.getItem('debug') === 'true';
  
  if (debugMode) {
    console.log("[DEBUG] ChatProvider rendering with state:", {
      agentId: agent?.id,
      orgId: organization?.id,
      isPublic,
      conversationId,
      messageCount: chatMessages.length,
      conversationState
    });
  }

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
