import React, { useState } from "react";
import { useChatContext } from "@/hooks/useChatContext";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { ConversationStarters } from "@/components/agent/chat/ConversationStarters";
import { FollowUpSuggestions } from "@/components/agent/chat/FollowUpSuggestions";
import { parseRichContent } from "@/utils/richContentParser";
import { useChatState } from "@/hooks/use-chat-state";
import { ChatContextType } from "@/hooks/useChatContext";

interface ChatContainerProps {
  isMobile?: boolean;
}

export const ChatContainer: React.FC<ChatContainerProps> = ({ isMobile = false }) => {
  const {
    agent,
    organization,
    isPublic,
    chatMessages,
    isLoading,
    isConversationLoading,
    canResetConversation,
    handleSendMessage,
    handleResetConversation,
    handleCloseConversation,
    brandColor,
    textColor,
    conversationId,
    calendlyMeta,
  } = useChatContext();

  // State for message pagination
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Get hasMoreMessages and loadMoreMessages from the context
  const context = useChatContext() as ChatContextType & {
    hasMoreMessages?: boolean;
    loadMoreMessages?: () => Promise<void>;
  };

  const hasMoreMessages = context.hasMoreMessages || false;
  const loadMoreMessagesFromContext = context.loadMoreMessages;

  const handleLoadMoreMessages = async () => {
    if (loadMoreMessagesFromContext && !isLoadingMore) {
      setIsLoadingMore(true);
      try {
        await loadMoreMessagesFromContext();
      } catch (error) {
        console.error("Error loading more messages:", error);
      } finally {
        setIsLoadingMore(false);
      }
    }
  };

  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;

  const lastAgentMessage = [...chatMessages].reverse().find(m => m.type === "agent");

  const richContent = lastAgentMessage ? parseRichContent(lastAgentMessage.content) : { bottomContent: [], belowContent: [] };
  console.log('Rich content parsed:', richContent);

  // Check if there's a scheduling widget
  const hasSchedulingWidget = richContent.belowContent?.some(item => item.type === 'SCHEDULING');
  console.log('Has scheduling widget:', hasSchedulingWidget);
  console.log('Below content items:', richContent.belowContent);

  // Add "I've booked a slot" suggestion if there's a scheduling widget
  const followUpSuggestions = [
    ...richContent.bottomContent.filter(item => item.type === 'FOLLOWUP').map(item => item.content),
    ...(hasSchedulingWidget ? ["I've booked a slot"] : [])
  ];
  console.log('Follow-up suggestions:', followUpSuggestions);

  const showFollowUps = followUpSuggestions.length > 0 && !showConversationStarters;
  console.log('Should show follow-ups:', showFollowUps, 'showConversationStarters:', showConversationStarters);

  return (
    <div className="flex flex-col h-full w-full bg-white">
      {/* messages - using flex-auto for better height responsiveness */}
      <div className="flex-auto min-h-0 overflow-y-auto">
        <ChatMessages
          chatMessages={chatMessages}
          isLoading={isLoading}
          isConversationLoading={isConversationLoading}
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          textColor={textColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onSendMessage={handleSendMessage}
          onCloseConversation={handleCloseConversation}
          hasMoreMessages={hasMoreMessages && !!conversationId}
          onLoadMoreMessages={handleLoadMoreMessages}
          isLoadingMore={isLoadingMore}
        />
      </div>

      {/* fixed elements at the bottom */}
      <div className="flex-none">
        {/* conversation starters (when it's first message) */}
        {showConversationStarters && (
          <div className="px-4 py-3">
            <div className="flex justify-end">
              <ConversationStarters
                starters={agent.conversation_starters}
                onStarterClick={handleSendMessage}
                brandColor={brandColor}
              />
            </div>
          </div>
        )}

        {/* follow‑up suggestions strip */}
        {showFollowUps && (
          <div className="px-4 py-3">
            <div className="flex justify-end">
              <FollowUpSuggestions suggestions={followUpSuggestions} onSuggestionClick={handleSendMessage} brandColor={brandColor} />
            </div>
          </div>
        )}

        {/* input bar */}
        <ChatInput
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          brandColor={brandColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onReset={handleResetConversation}
          canReset={canResetConversation}
          isDisabled={calendlyMeta !== null && calendlyMeta !== undefined}
          placeholder={calendlyMeta ? "Please complete booking first..." : "Type your message..."}
        />
      </div>

      {/* Only show floating reset button if not public and not already in input */}
      {chatMessages.length > 1 && !isPublic && !canResetConversation && (
        <ResetButton onReset={handleResetConversation} isLoading={isLoading} canReset={true} brandColor={brandColor} />
      )}
    </div>
  );
};