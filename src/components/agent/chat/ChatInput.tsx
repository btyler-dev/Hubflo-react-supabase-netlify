import React, { useState, useRef} from 'react';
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

  return (
    <div className="flex items-center gap-3 w-full px-4 py-3 bg-white">
      <div
        className={`
          flex-1 relative h-12 rounded-full overflow-hidden bg-white
          ${isDisabled ? 'opacity-50' : ''}
        `}
        style={{
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
          border: '1px solid #e5e7eb',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={onFocus}
          disabled={isLoading || isDisabled}
          placeholder={placeholder}
          className="w-full h-full bg-transparent focus:outline-none"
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
          className="h-12 w-12 flex-shrink-0 rounded-full border border-gray-200"
          title="Start a new conversation"
        >
          <RefreshCcwIcon size={18} />
        </Button>
      )}
    </div>
  );
};
