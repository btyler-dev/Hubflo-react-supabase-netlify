
import React from 'react';
import { Avatar } from '@/components/ui/avatar';
import TypingIndicator from './TypingIndicator';
import { ChatMessageType } from './types';
import { MessageContent } from './MessageContent';

interface ChatMessageBubbleProps {
  content: string;
  type: ChatMessageType;
  agent?: any;
  isLoading?: boolean;
  brandColor?: string;
}

const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({ 
  content, 
  type, 
  agent, 
  isLoading = false,
  brandColor = "#060520"
}) => {
  const isAgentMessage = type === 'agent';
  const isUserMessage = type === 'user';
  const isTypingIndicator = type === 'typing';
  
  return (
    <div className={`flex ${isAgentMessage ? 'items-start' : 'justify-end'}`}>
      {isAgentMessage && (
        <div className="mr-2">
          <Avatar className="h-8 w-8">
            {agent?.avatar_url ? (
              <img src={agent.avatar_url} alt={agent.title} />
            ) : (
              <div className="bg-primary h-full w-full flex items-center justify-center text-white">
                {agent?.title?.[0] || 'A'}
              </div>
            )}
          </Avatar>
        </div>
      )}
      
      <div className={`max-w-[80%] ${isAgentMessage ? 'bg-muted' : 'bg-primary text-white'} rounded-lg p-3`}>
        {isTypingIndicator ? (
          <TypingIndicator brandColor={brandColor} />
        ) : isLoading ? (
          <div className="flex items-center space-x-2 animate-pulse">
            <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
            <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
            <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
          </div>
        ) : (
          <MessageContent content={content} />
        )}
      </div>
    </div>
  );
};

export default ChatMessageBubble;
