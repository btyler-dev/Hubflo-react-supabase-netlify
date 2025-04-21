import React, { useEffect, useRef, useState } from "react";
import { ChatMessage } from "./types";
import { Button } from "@/components/ui/button";
import { processMessageContent } from "@/utils/followUpSuggestions";
import ChatMessageBubble from "./ChatMessageBubble";
import { ChevronDown } from "lucide-react";
import { Tables } from "@/types/database.types";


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
  const messages: ProcessedChatMessage[] = chatMessages.map((m) =>
    m.type === "agent"
      ? { ...m, displayContent: processMessageContent(m.content) }
      : m
  );

  const padding = isMobile ? "p-3" : "p-4";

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
        {/* empty‑state */}
        {messages.length === 0 && !isLoading ? (
          <div className="flex items-center justify-center py-10">
            <p className="text-muted-foreground">
              Start a conversation with {agent?.agent_name || agent?.title || "the AI"}
            </p>
          </div>
        ) : (
          messages.map((msg, i) => (
            <ChatMessageBubble
              key={i}
              content={
                msg.type === "agent" && msg.displayContent
                  ? msg.displayContent
                  : msg.content
              }
              type={msg.type}
              agent={agent}
              organization={organization}
              isLoading={
                isLoading && i === messages.length - 1 && msg.type === "agent"
              }
              brandColor={brandColor}
              textColor={textColor}
              onCloseConversation={onCloseConversation}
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