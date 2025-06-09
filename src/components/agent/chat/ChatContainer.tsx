import React, { useState, useEffect } from "react";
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
import { useChatState } from "@/hooks/use-chat-state";
import { ChatContextType } from "@/hooks/useChatContext";
import { supabase } from "@/integrations/supabase/client";
import { useSearchParams } from "react-router-dom";
import { sanitizeBrandColor } from "@/lib/utils";

interface ChatContainerProps {
  isMobile?: boolean;
  constrainWidth?: boolean;
}

export const ChatContainer: React.FC<ChatContainerProps> = ({
  isMobile = false,
  constrainWidth = false,
}) => {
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

  console.log("Rich content parsed and filtered:", richContent);

  // Check if there's a scheduling widget
  const hasSchedulingWidget = richContent.belowContent?.some(
    (item) => item.type === "SCHEDULING" || item.type === "CALENDLY",
  );
  console.log("Has scheduling widget:", hasSchedulingWidget);
  console.log("Below content items:", richContent.belowContent);

  // Add "I've booked a slot" suggestion only if there's a scheduling widget
  // This is now handled by filterRichContentByCapabilities
  const followUpSuggestions = [
    ...richContent.bottomContent
      .filter((item) => item.type === "FOLLOWUP")
      .map((item) => item.content),
    ...(hasSchedulingWidget ? ["I've booked a slot"] : []),
  ];
  console.log("Follow-up suggestions:", followUpSuggestions);

  const showFollowUps =
    followUpSuggestions.length > 0 && !showConversationStarters;
  console.log(
    "Should show follow-ups:",
    showFollowUps,
    "showConversationStarters:",
    showConversationStarters,
  );

  // Check for embed mode
  const [searchParams] = useSearchParams();
  const isEmbedded =
    searchParams.get("embed") === "true" ||
    searchParams.get("embedBubble") === "true";

  // Always apply the same background system as public chat page (2-layer system) - fix hex opacity and sanitize brand color
  const containerStyle: React.CSSProperties = {
    background: `linear-gradient(to bottom, ${sanitizeBrandColor(organization?.brand_color || "#3b82f6")}26 0%, #ffffff 100%)`,
    height: isEmbedded ? "100%" : "100dvh",
    width: isEmbedded ? "100%" : "auto",
  };

  const hasCustomBackground =
    organization?.chat_background &&
    organization.chat_background !== "default" &&
    organization.chat_background !== "Default - Linear Background";

  const customBackgroundUrl = hasCustomBackground
    ? supabase.storage
        .from("image_library")
        .getPublicUrl(`chat_backgrounds/${organization.chat_background}`).data
        .publicUrl
    : null;

  return (
    <div
      className="relative flex h-[100dvh] flex-col overflow-hidden bg-white"
      style={containerStyle} // Always apply the linear gradient background
    >
      {/* Custom Background Overlay */}
      {hasCustomBackground && customBackgroundUrl && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: organization?.brand_color || "#3b82f6",
            maskImage: `url(${customBackgroundUrl})`,
            WebkitMaskImage: `url(${customBackgroundUrl})`,
            maskSize: "cover",
            WebkitMaskSize: "cover",
            maskPosition: "center center",
            WebkitMaskPosition: "center center",
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
            backgroundPosition: "center center",
            backgroundRepeat: "no-repeat",
            backgroundSize: "cover",
            opacity: 0.06,
            zIndex: 0,
            pointerEvents: "none",
          }}
        />
      )}
      {/* Content needs to be on a higher z-index or a child of the mask if the mask is not self-closing */}
      <div className="relative z-[1] flex flex-auto min-h-0 flex-col overflow-hidden">
        {" "}
        {/* Added z-[1] and flex-col */}
        {/* messages - using flex-auto for better height responsiveness */}
        <div className="flex-auto min-h-0 overflow-y-auto bg-transparent">
          {" "}
          {/* Ensure this layer is transparent */}
          <div className={constrainWidth ? "max-w-[770px] mx-auto" : ""}>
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
        </div>
        {/* fixed elements at the bottom, ensure they are on top of the mask layer */}
        <div
          className={`relative z-[1] flex-none ${isMobile ? "sticky bottom-0 bg-white" : ""}`}
        >
          {" "}
          {/* Added Safari-specific positioning fixes and safe area support */}
          {/* conversation starters (when it's first message) */}
          {showConversationStarters && (
            <div
              className={
                constrainWidth ? "max-w-[770px] mx-auto px-4 py-3" : "px-4 py-3"
              }
            >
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
            <div
              className={
                constrainWidth ? "max-w-[770px] mx-auto px-4 py-3" : "px-4 py-3"
              }
            >
              <div className="flex justify-end">
                <FollowUpSuggestions
                  suggestions={followUpSuggestions}
                  onSuggestionClick={handleSendMessage}
                  brandColor={brandColor}
                />
              </div>
            </div>
          )}
          {/* input bar */}
          <div className={constrainWidth ? "max-w-[770px] mx-auto" : ""}>
            <ChatInput
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              brandColor={brandColor}
              isPublic={isPublic}
              isMobile={isMobile}
              onReset={handleResetConversation}
              canReset={canResetConversation}
              isDisabled={false}
              placeholder="Type your message..."
            />
          </div>
        </div>
        {/* Only show floating reset button if not public and not already in input */}
        {chatMessages.length > 1 && !isPublic && !canResetConversation && (
          <ResetButton
            onReset={handleResetConversation}
            isLoading={isLoading}
            canReset={true}
            brandColor={brandColor}
          />
        )}
        {/* Powered by Hubflo - only show for public chats and if branding is enabled, ensure it's on top */}
        {isPublic && organization?.display_hubflo_branding !== false && (
          <div className="relative z-[1] px-4 py-2 text-center bg-gray-100 border-t">
            {" "}
            {/* Added z-[1] */}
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
        )}
      </div>
    </div>
  );
};
