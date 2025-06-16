import React, { useState } from "react";
import { useChatContext } from "@/hooks/useChatContext";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { ConversationStarters } from "@/components/agent/chat/ConversationStarters";
import { FollowUpSuggestions } from "@/components/agent/chat/FollowUpSuggestions";
import {
  parseRichContent,
  filterRichContentByCapabilities,
} from "@/utils/richContentParser";
import { ChatContextType } from "@/hooks/useChatContext";
import { sanitizeBrandColor } from "@/lib/utils";

export const MobileChatContainer: React.FC = () => {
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

  const showConversationStarters =
    chatMessages.length === 1 && agent?.conversation_starters?.length > 0;

  const lastAgentMessage = [...chatMessages]
    .reverse()
    .find((m) => m.type === "agent");

  // Parse rich content and filter based on agent capabilities
  const parsedContent = lastAgentMessage
    ? parseRichContent(lastAgentMessage.content)
    : {
        cleanContent: "",
        insideContent: [],
        bottomContent: [],
        belowContent: [],
      };
  const richContent = filterRichContentByCapabilities(parsedContent, agent);

  // Check if there's a scheduling widget
  const hasSchedulingWidget = richContent.belowContent?.some(
    (item) => item.type === "SCHEDULING" || item.type === "CALENDLY",
  );

  // Add "I've booked a slot" suggestion only if there's a scheduling widget
  const followUpSuggestions = [
    ...richContent.bottomContent
      .filter((item) => item.type === "FOLLOWUP")
      .map((item) => item.content),
    ...(hasSchedulingWidget ? ["I've booked a slot"] : []),
  ];

  const showFollowUps =
    followUpSuggestions.length > 0 && !showConversationStarters;

  // Mobile-optimized background styling - use stable height that won't interfere with fixed header
  const containerStyle: React.CSSProperties = {
    background: `linear-gradient(to bottom, ${sanitizeBrandColor(organization?.brand_color || "#3b82f6")}26 0%, #ffffff 100%)`,
    height: "100vh", // Use stable viewport height to prevent header repositioning
    width: "100%",
  };

  // Note: Custom background properties removed since they don't exist in the current type definition
  // This will prevent TypeScript errors

  return (
    <div
      className="relative flex h-full w-full max-w-full flex-col overflow-hidden bg-white"
      style={containerStyle}
    >
      {/* Messages area - scrollable content with top padding for fixed header */}
      <div
        className="flex-auto min-h-0 overflow-y-auto bg-transparent w-full max-w-full"
        style={{
          paddingTop: "calc(64px + env(safe-area-inset-top, 0px))",
          paddingBottom: isPublic
            ? "calc(140px + env(safe-area-inset-bottom, 0px))" // Increased for input + footer + padding
            : "calc(120px + env(safe-area-inset-bottom, 0px))", // Increased for input + padding
        }}
      >
        <div className="w-full max-w-full">
          {/* Mobile-specific: Banner section at the top of messages - scrolls with content */}
          {organization?.banner_url && (
            <div className="flex-none w-full max-w-full">
              <div className="w-full max-w-full overflow-hidden">
                <img
                  src={organization.banner_url}
                  alt="Organization Banner"
                  className="w-full h-auto object-cover max-h-[140px] max-w-full"
                />
              </div>
            </div>
          )}

          <ChatMessages
            chatMessages={chatMessages}
            isLoading={isLoading}
            isConversationLoading={isConversationLoading}
            agent={agent}
            organization={organization}
            brandColor={brandColor}
            textColor={textColor}
            isPublic={isPublic}
            isMobile={true}
            onSendMessage={handleSendMessage}
            onCloseConversation={handleCloseConversation}
            hasMoreMessages={hasMoreMessages && !!conversationId}
            onLoadMoreMessages={handleLoadMoreMessages}
            isLoadingMore={isLoadingMore}
          />
        </div>
      </div>

      {/* Mobile-specific: Only show floating reset button if not public and not already in input */}
      {chatMessages.length > 1 && !isPublic && !canResetConversation && (
        <ResetButton
          onReset={handleResetConversation}
          isLoading={isLoading}
          canReset={true}
          brandColor={brandColor}
          isMobile={true}
        />
      )}

      {/* Unified Fixed Bottom Area - Input + Footer combined with zero spacing */}
      <div
        className="fixed bottom-0 left-0 right-0 z-[2] w-full max-w-full overflow-hidden bg-white"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          paddingLeft: "env(safe-area-inset-left, 0px)",
          paddingRight: "env(safe-area-inset-right, 0px)",
        }}
      >
        {/* Conversation starters - full width */}
        {showConversationStarters && (
          <div className="w-full px-4 py-3 bg-white">
            <div className="flex justify-end">
              <ConversationStarters
                starters={agent.conversation_starters}
                onStarterClick={handleSendMessage}
                brandColor={brandColor}
              />
            </div>
          </div>
        )}

        {/* Follow-up suggestions - full width */}
        {showFollowUps && (
          <div className="w-full px-4 py-3 bg-white">
            <div className="flex justify-end">
              <FollowUpSuggestions
                suggestions={followUpSuggestions}
                onSuggestionClick={handleSendMessage}
                brandColor={brandColor}
              />
            </div>
          </div>
        )}

        {/* Input bar - full width, part of unified bottom */}
        <div className="w-full bg-white">
          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            brandColor={brandColor}
            isPublic={isPublic}
            isMobile={true}
            onReset={handleResetConversation}
            canReset={canResetConversation}
            isDisabled={false}
            placeholder="Type your message..."
          />
        </div>

        {/* Powered by Hubflo - directly attached to input with zero spacing */}
        {isPublic && (
          <div className="w-full text-center bg-gray-100 border-t">
            <div className="px-4 py-2">
              <a
                href="https://hubflo.com/agents"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center text-gray-400 text-xs hover:underline transition-all"
              >
                <div className="w-4 h-4 rounded-full overflow-hidden mr-1.5 flex-shrink-0">
                  <img
                    src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20squared%20hubflo.webp"
                    alt="Hubflo Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                Powered by Hubflo
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
