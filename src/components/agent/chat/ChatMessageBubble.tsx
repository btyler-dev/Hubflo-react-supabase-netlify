import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';

interface ChatMessageBubbleProps {
  content: string;
  type: 'user' | 'agent' | 'system';
  agent?: any;
  isLoading?: boolean;
  brandColor?: string;
  organization?: any;
  textColor?: string;
}

const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  content,
  type,
  agent,
  organization,
  isLoading = false,
  brandColor = "#060520",
  textColor = "#FFFFFF"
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
          className="px-4 py-3 rounded-[7px] max-w-[80%]"
          style={{
            backgroundColor: brandColor,
            color: textColor || '#FFFFFF'
          }}
        >
          {content}
        </div>
      </div>
    );
  }

  const avatarUrl = organization?.logo_url || agent?.avatar_url;

  return (
    <div className="flex items-start gap-2">
      <Avatar className="h-8 w-8">
        {avatarUrl ? (
          <AvatarImage src={avatarUrl} alt={agent?.name || 'AI'} />
        ) : (
          <AvatarFallback>
            {(organization?.name || agent?.name || 'AI').substring(0, 2)}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="bg-[#f2f2f2] p-3 rounded-[7px] max-w-[80%] text-black prose prose-sm">
        <ReactMarkdown>
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
};

export default ChatMessageBubble;
