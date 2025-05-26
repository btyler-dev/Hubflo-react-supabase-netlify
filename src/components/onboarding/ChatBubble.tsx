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
        <Avatar className="h-20 w-20 flex-shrink-0">
          <AvatarImage 
            src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/avatars/Lexi%20micro%20gif.gif" 
            alt="Lexi AI" 
            className="object-cover"
          />
          <AvatarFallback className="bg-blue-500 text-white text-lg font-medium">
            L
          </AvatarFallback>
        </Avatar>
      )}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 max-w-md">
        {isTyping ? (
          <TypingAnimation 
            text={message} 
            speed={30}
            onComplete={onTypingComplete}
            className="text-gray-800"
          />
        ) : (
          <span className="text-gray-800">{message}</span>
        )}
      </div>
    </div>
  );
} 