import React, { useState, useRef, useEffect } from 'react';
import { SendIcon, RefreshCcwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
  brandColor = '#060520',
  isPublic = false,
  isMobile = false,
  onReset,
  canReset = false,
  isDisabled = false,
  placeholder = "Type your message..."
}) => {
  const [message, setMessage] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (message.trim() && !isLoading && !isDisabled) {
      onSendMessage(message);
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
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

  // Generate styles for the gradient border
  const gradientBorderStyle = {
    border: isFocused ? '1px solid transparent' : '1px solid #e5e7eb',
    background: isFocused 
      ? `linear-gradient(white, white) padding-box, linear-gradient(45deg, ${brandColor}, ${brandColor}80) border-box`
      : 'white',
    borderRadius: '9999px',
    position: 'relative' as const,
  };

  return (
    <div className="flex items-center gap-3 w-full px-4 py-3 bg-transparent">
      <div
        className={`
          flex-1 relative h-12 rounded-full overflow-hidden
          ${isDisabled ? 'opacity-50' : ''}
        `}
        style={gradientBorderStyle}
      >
        <input
          ref={inputRef}
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isLoading || isDisabled}
          placeholder={placeholder}
          className="w-full h-full bg-transparent focus:outline-none rounded-full"
          style={{
            border: 'none',
            paddingLeft: '18px',
            paddingRight: '60px',
            fontSize: '15px'
          }}
          autoComplete="off"
        />

        <Button
          type="button"
          onClick={handleSend}
          disabled={isLoading || !message.trim() || isDisabled}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 p-0 w-9 h-9 rounded-full"
          style={{
            backgroundColor: brandColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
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
