import React, { useState, useRef, useEffect } from "react";
import { SendIcon, RefreshCcwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  onFocus?: () => void;
  brandColor?: string;
  isPublic?: boolean;
  isMobile?: boolean;
  onReset?: () => void;
  canReset?: boolean;
  isDisabled?: boolean;
  placeholder?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  onFocus,
  brandColor = "#060520",
  onReset,
  canReset = false,
  isDisabled = false,
  placeholder = "Type your message... (Shift+Enter for new line)",
}) => {
  const [message, setMessage] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (message.trim() && !isLoading && !isDisabled) {
      onSendMessage(message);
      setMessage("");
      // Reset textarea height after sending
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Send message on Enter, but allow Shift+Enter for new lines
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (onFocus) onFocus();
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  // Auto-resize textarea based on content
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      // Limit height to max 120px (about 4-5 lines)
      textarea.style.height = `${Math.min(scrollHeight, 120)}px`;
    }
  }, [message]);

  // Generate styles for the gradient border
  const gradientBorderStyle = {
    border: isFocused ? "1px solid transparent" : "1px solid #e5e7eb",
    background: isFocused
      ? `linear-gradient(white, white) padding-box, linear-gradient(45deg, ${brandColor}, ${brandColor}80) border-box`
      : "white",
    borderRadius: "20px", // Changed from 9999px to accommodate multiline
    position: "relative" as const,
    minHeight: "48px", // Ensure consistent minimum height
  };

  return (
    <div className="flex items-end gap-3 w-full px-4 py-3 bg-transparent">
      <div
        className={`
          flex-1 relative rounded-lg overflow-hidden
          ${isDisabled ? "opacity-50" : ""}
        `}
        style={gradientBorderStyle}
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isLoading || isDisabled}
          placeholder={placeholder}
          className="w-full bg-transparent focus:outline-none resize-none overflow-hidden"
          style={{
            border: "none",
            paddingLeft: "18px",
            paddingRight: "60px",
            paddingTop: "12px",
            paddingBottom: "12px",
            fontSize: "15px",
            lineHeight: "1.4",
            minHeight: "24px",
            maxHeight: "120px",
          }}
          autoComplete="off"
          rows={1}
        />

        <Button
          type="button"
          onClick={handleSend}
          disabled={isLoading || !message.trim() || isDisabled}
          className="absolute right-2 bottom-2 p-0 w-9 h-9 rounded-full"
          style={{
            backgroundColor: brandColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-label="Send message"
        >
          <SendIcon size={16} className="text-white" />
        </Button>
      </div>

      {canReset && onReset && (
        <Button
          variant="outline"
          size="icon"
          onClick={onReset}
          disabled={isLoading}
          className="h-12 w-12 flex-shrink-0 rounded-full border border-gray-200 bg-white"
          title="Start a new conversation"
        >
          <RefreshCcwIcon size={18} />
        </Button>
      )}
    </div>
  );
};
