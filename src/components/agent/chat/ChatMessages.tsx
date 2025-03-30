
// We need to modify the ChatMessages component to handle and display follow-up suggestions
// Since this file is marked as read-only, we'll have to create a new component that wraps it
// and adds the follow-up suggestion functionality

import React from 'react';
import { ChatMessage } from './types';
import { Button } from '@/components/ui/button';
import { FollowUpSuggestions, parseFollowUpSuggestions, processMessageContent } from './FollowUpSuggestions';

type FollowUpSuggestionsWrapperProps = {
  chatMessages: ChatMessage[];
  isLoading: boolean;
  agent: any;
  organization?: any;
  brandColor?: string;
  textColor?: string;
  isPublic?: boolean;
  isMobile?: boolean;
  onSendMessage: (message: string) => void;
};

// Import the original ChatMessages component - but NOT from this file to avoid circular dependencies
// We'll recreate the functionality here directly to avoid the circular reference issue
const ChatMessages = ({
  chatMessages,
  isLoading,
  agent,
  organization,
  brandColor = "#060520",
  textColor = "#FFFFFF",
  isPublic = false,
  isMobile = false,
  onSendMessage
}: FollowUpSuggestionsWrapperProps) => {
  // Find the last agent message to extract suggestions from
  const lastAgentMessage = [...chatMessages].reverse().find(msg => msg.type === 'agent');
  
  // Process messages to remove suggestion tags from the displayed content
  const processedMessages = chatMessages.map(msg => {
    if (msg.type === 'agent') {
      return {
        ...msg,
        displayContent: processMessageContent(msg)
      };
    }
    return msg;
  });
  
  // Import the required components for rendering chat bubbles
  const ChatBubble = require('@/components/agent/ChatBubble').default;
  
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {processedMessages.length === 0 && !isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">
              Start a conversation with {agent?.name || "the AI"}
            </p>
          </div>
        ) : (
          processedMessages.map((message, index) => (
            <ChatBubble
              key={index}
              message={message.type === 'agent' ? message.displayContent || message.content : message.content}
              type={message.type}
              agent={agent}
              isLoading={isLoading && index === processedMessages.length - 1}
            />
          ))
        )}
        
        {isLoading && processedMessages.length === 0 && (
          <ChatBubble
            message=""
            type="agent"
            agent={agent}
            isLoading={true}
          />
        )}
      </div>
      
      {lastAgentMessage && !isLoading && (
        <FollowUpSuggestions
          lastAgentMessage={lastAgentMessage}
          onSuggestionClick={onSendMessage}
          brandColor={brandColor}
        />
      )}
    </div>
  );
};

// Export the wrapped component
export { ChatMessages };
