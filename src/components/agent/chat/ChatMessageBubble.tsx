
import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';

interface ChatMessageBubbleProps {
  content: string;
  type: 'user' | 'agent' | 'system';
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
  if (isLoading) {
    return (
      <div className="flex items-start gap-2 animate-pulse">
        <Avatar className="h-8 w-8">
          <AvatarFallback>
            {agent?.name?.substring(0, 2) || 'AI'}
          </AvatarFallback>
        </Avatar>
        <div className="bg-muted h-6 w-24 rounded-md"></div>
      </div>
    );
  }

  if (type === 'system') {
    return (
      <div className="text-center text-sm text-muted-foreground py-2">
        {content}
      </div>
    );
  }

  if (type === 'user') {
    return (
      <div className="flex justify-end">
        <div 
          className="text-primary-foreground p-3 rounded-lg max-w-[80%]"
          style={{ backgroundColor: brandColor }}
        >
          {content}
        </div>
      </div>
    );
  }

  // Agent message with markdown support
  return (
    <div className="flex items-start gap-2">
      <Avatar className="h-8 w-8">
        {agent?.avatar_url ? (
          <AvatarImage src={agent.avatar_url} alt={agent?.name || 'AI'} />
        ) : (
          <AvatarFallback>
            {agent?.name?.substring(0, 2) || 'AI'}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="bg-muted p-3 rounded-lg max-w-[80%] text-gray-800 prose prose-sm">
        <ReactMarkdown>
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
};

export default ChatMessageBubble;
