import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { TypingAnimation } from './TypingAnimation';

interface ChatBubbleProps {
  message: string;
  isTyping?: boolean;
  onTypingComplete?: () => void;
  showAvatar?: boolean;
}

export function ChatBubble({ message, isTyping = false, onTypingComplete, showAvatar = true }: ChatBubbleProps) {
  return (
    <div className="flex items-start gap-3 mb-6">
      {showAvatar && (
        <Avatar className="flex-shrink-0" style={{ width: '100px', height: '100px' }}>
          <AvatarImage 
            src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/avatars/Lexi%20micro%20gif.gif" 
            alt="Lexi AI" 
            className="object-cover"
          />
          <AvatarFallback className="bg-blue-500 text-white text-xl font-medium">
            L
          </AvatarFallback>
        </Avatar>
      )}
      <div 
        className="bg-white p-4 rounded-2xl border border-gray-100 max-w-md"
        style={{ boxShadow: "1px 1px 3px rgba(0, 0, 0, 0.08)" }}
      >
        {isTyping ? (
          <TypingAnimation 
            text={message} 
            speed={30}
            onComplete={onTypingComplete}
            className="text-gray-800 text-base whitespace-pre-wrap"
          />
        ) : (
          <span className="text-gray-800 text-base whitespace-pre-wrap">{message}</span>
        )}
      </div>
    </div>
  );
} 