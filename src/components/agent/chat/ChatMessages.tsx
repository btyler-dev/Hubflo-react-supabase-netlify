import React, { useEffect, useRef, useState } from "react";
import { ChatMessage } from "./types";
import { Button } from "@/components/ui/button";
import { processMessageContent } from "@/utils/followUpSuggestions";
import ChatMessageBubble from "./ChatMessageBubble";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Tables } from "@/types/database.types";
import { useSearchParams } from "react-router-dom";


type ChatMessagesProps = {
  chatMessages: ChatMessage[];
  isLoading: boolean;
  agent: Tables<"agents">;
  organization?: Tables<"organizations">;
  brandColor?: string;
  textColor?: string;
  isPublic?: boolean;
  isMobile?: boolean;
  onSendMessage: (message: string) => void;
  onCloseConversation?: () => void;
  hasMoreMessages?: boolean;
  onLoadMoreMessages?: () => Promise<void>;
  isLoadingMore?: boolean;
  isConversationLoading?: boolean;
};

type ProcessedChatMessage = ChatMessage & { displayContent?: string };

const ChatMessages: React.FC<ChatMessagesProps> = ({
  chatMessages,
  isLoading,
  agent,
  organization,
  brandColor = "#060520",
  textColor = "#FFFFFF",
  isPublic = false,
  isMobile = false,
  onSendMessage,
  onCloseConversation,
  hasMoreMessages = false,
  onLoadMoreMessages,
  isLoadingMore = false,
  isConversationLoading = false,
}) => {
  /* ------------------------------------------------------------------ */
  /* scroll‑handling                                                     */
  /* ------------------------------------------------------------------ */
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // track manual scroll position
  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container) return;

    const onScroll = () => {
      const atBottom =
        Math.abs(
          container.scrollHeight - container.scrollTop - container.clientHeight
        ) < 50;
      setAutoScroll(atBottom);
    };

    container.addEventListener("scroll", onScroll);
    return () => container.removeEventListener("scroll", onScroll);
  }, []);

  // actual scroll
  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => {
    if (autoScroll) scrollToBottom();
  }, [chatMessages, isLoading, autoScroll]);

  /* ------------------------------------------------------------------ */
  /* message preprocessing                                               */
  /* ------------------------------------------------------------------ */
  // Now we'll use our rich content parser in the ChatMessageBubble component directly
  const messages = chatMessages;

  // Check for embedded widget mode
  const [searchParams] = useSearchParams();
  const isEmbeddedWidget = searchParams.get('embedBubble') === 'true';

  // Apply 1rem padding for embedded widgets, otherwise use default padding
  const padding = isEmbeddedWidget ? "p-4" : (isMobile ? "p-3" : "p-4");

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */
  return (
    <div className="w-full h-full relative">
      {/* scroll container */}
      <div
        ref={chatContainerRef}
        className={`flex flex-col ${padding} space-y-4 overflow-y-auto h-full`}
      >
        {isConversationLoading ? (
          <div className="flex justify-center items-center h-full w-full">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2"
                style={{ borderColor: brandColor }}></div>
              <div className="text-sm mt-2 text-gray-500">Loading conversation...</div>
            </div>
          </div>
        ) : (
          <>
            {/* Load More button */}
            {hasMoreMessages && onLoadMoreMessages && chatMessages.length > 0 && (
              <div className="flex justify-center sticky top-0 z-10 py-2">
                <Button
                  onClick={onLoadMoreMessages}
                  disabled={isLoadingMore}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                >
                  {isLoadingMore ? (
                    <span>Loading...</span>
                  ) : (
                    <>
                      <ChevronUp size={16} />
                      <span>Load earlier messages</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* empty‑state */}
            {chatMessages.length === 0 && !isLoading ? (
              <div className="flex items-center justify-center py-10">
                <p className="text-muted-foreground">
                  Start a conversation with {agent?.agent_name || agent?.title || "the AI"}
                </p>
              </div>
            ) : (
              chatMessages.map((msg, i) => (
                <ChatMessageBubble
                  key={i}
                  content={msg.content}
                  type={msg.type}
                  agent={agent}
                  organization={organization}
                  isLoading={
                    isLoading && i === chatMessages.length - 1 && msg.type === "agent"
                  }
                  brandColor={brandColor}
                  textColor={textColor}
                  onCloseConversation={onCloseConversation}
                  onSendMessage={onSendMessage}
                />
              ))
            )}

            {/* typing dots */}
            {isLoading && (
              <div className="flex items-start">
                <div className="flex items-center p-3 rounded-[7px] max-w-[80%] bg-[#f2f2f2]">
                  <div className="typing-animation flex space-x-1">
                    <div
                      className="dot w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    />
                    <div
                      className="dot w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    />
                    <div
                      className="dot w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* anchor for scroll‑to‑bottom */}
            <div ref={messagesEndRef} className="h-1" />
          </>
        )}
      </div>

      {/* floating “scroll to latest” button */}
      {!autoScroll && messages.length > 0 && (
        <Button
          onClick={() => {
            scrollToBottom();
            setAutoScroll(true);
          }}
          className="fixed bottom-24 right-4 h-10 w-10 p-2 rounded-full shadow-md z-20"
          style={{ backgroundColor: brandColor, color: textColor }}
          aria-label="Scroll to latest messages"
        >
          <ChevronDown size={20} />
        </Button>
      )}
    </div>
  );
};

export { ChatMessages };