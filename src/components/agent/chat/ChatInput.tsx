
import React, { useState, useRef, useEffect } from 'react';
import { SendIcon, RefreshCcwIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ChatInputProps {
  onSubmit: (message: string) => void;
  onChange?: (message: string) => void;
  value?: string;
  isLoading: boolean;
  onFocus?: () => void;
  brandColor?: string;
  isPublic?: boolean;
  isMobile?: boolean;
  onReset?: () => void;
  canReset?: boolean;
  isDisabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSubmit,
  onChange,
  value = '',
  isLoading,
  onFocus,
  brandColor = '#060520',
  isPublic = false,
  isMobile = false,
  onReset,
  canReset = false,
  isDisabled = false
}) => {
  const [message, setMessage] = useState(value);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync the internal state with the value prop
  useEffect(() => {
    setMessage(value);
  }, [value]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [message]);

  const handleSend = () => {
    if (message.trim() && !isLoading && !isDisabled) {
      onSubmit(message);
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setMessage(newValue);
    if (onChange) {
      onChange(newValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex w-full items-end gap-2">
      <div 
        className={`
          flex-1 relative rounded-md overflow-hidden focus-within:ring-2 
          border border-gray-300 bg-white
          ${isDisabled ? 'opacity-50' : ''}
        `}
        style={{ 
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          '--ring-color': `${brandColor}40`
        } as React.CSSProperties}
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={onFocus}
          disabled={isLoading || isDisabled}
          placeholder={isDisabled ? "Please provide your details to start chatting..." : "Type your message..."}
          className="w-full p-3 pr-12 focus:outline-none resize-none min-h-[40px] max-h-[120px] text-gray-800"
          rows={1}
        />
        <Button
          type="button"
          onClick={handleSend}
          disabled={isLoading || !message.trim() || isDisabled}
          className="absolute right-1 bottom-1 p-2 h-auto"
          style={{
            backgroundColor: brandColor,
            transitionProperty: 'opacity',
          }}
          aria-label="Send message"
        >
          <SendIcon size={18} className="text-white" />
        </Button>
      </div>
      
      {canReset && onReset && (
        <Button
          variant="outline"
          size="icon"
          onClick={onReset}
          disabled={isLoading}
          className="h-10 w-10 flex-shrink-0"
          title="Start a new conversation"
        >
          <RefreshCcwIcon size={18} />
        </Button>
      )}
    </div>
  );
};

export default ChatInput;
