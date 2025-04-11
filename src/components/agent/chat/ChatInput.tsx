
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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [message]);

  const handleSend = () => {
    if (message.trim() && !isLoading && !isDisabled) {
      onSendMessage(message);
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Apply appropriate classes based on mobile view
  const containerClass = isMobile ? "px-2 w-full" : "w-full";

  return (
    <div className={`flex items-end gap-2 ${containerClass}`}>
      <div 
        className={`
          flex-1 relative rounded-[24px] overflow-hidden
          ${isDisabled ? 'opacity-50' : ''}
        `}
        style={{ 
          boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
          height: '48px',
          border: '1px solid var(--input-border-default)',
        }}
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={onFocus}
          disabled={isLoading || isDisabled}
          placeholder={placeholder}
          className="w-full px-4 py-[14px] pr-[72px] focus:outline-none resize-none min-h-[48px] max-h-[120px] text-[#060520] bg-white focus:border-[#0c111d] focus:ring-1 focus:shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]"
          rows={1}
          style={{
            borderRadius: '24px',
            border: 'none'
          }}
          autoComplete="off"
        />
        <Button
          type="button"
          onClick={handleSend}
          disabled={isLoading || !message.trim() || isDisabled}
          className="absolute right-2 bottom-[6px] p-2 h-[36px] w-[36px] rounded-full"
          style={{
            backgroundColor: brandColor,
            color: '#FFFFFF',
            transitionProperty: 'opacity',
            padding: 0,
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
          className="h-10 w-10 flex-shrink-0 rounded-[7px]"
          title="Start a new conversation"
        >
          <RefreshCcwIcon size={18} />
        </Button>
      )}
    </div>
  );
};
