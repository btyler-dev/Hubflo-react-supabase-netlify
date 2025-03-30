
// We need to modify the ChatMessages component to handle and display follow-up suggestions
// Since this file is marked as read-only, we'll have to create a new component that wraps it
// and adds the follow-up suggestion functionality

import React from 'react';
import { ChatMessage } from './types';
import { Button } from '@/components/ui/button';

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

const parseFollowUpSuggestions = (content: string): string[] => {
  const suggestions: string[] = [];
  const regex = /<f>(.*?)<\/f>/g;
  let match;
  
  while ((match = regex.exec(content)) !== null) {
    suggestions.push(match[1]);
  }
  
  return suggestions;
};

// This wrapper component extracts follow-up suggestions and renders them as clickable buttons
export const FollowUpSuggestionsWrapper = ({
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
  const followUpSuggestions = lastAgentMessage ? parseFollowUpSuggestions(lastAgentMessage.content) : [];
  
  // Remove the suggestion tags from the displayed message
  const processedMessages = chatMessages.map(msg => {
    if (msg.type === 'agent') {
      return {
        ...msg,
        displayContent: msg.content.replace(/<f>.*?<\/f>/g, '')
      };
    }
    return msg;
  });
  
  const handleSuggestionClick = (suggestion: string) => {
    onSendMessage(suggestion);
  };
  
  // Import and use the original ChatMessages component
  const { ChatMessages } = require('@/components/agent/chat/ChatMessages');
  
  return (
    <div className="flex flex-col h-full">
      <ChatMessages
        chatMessages={processedMessages}
        isLoading={isLoading}
        agent={agent}
        organization={organization}
        brandColor={brandColor}
        textColor={textColor}
        isPublic={isPublic}
        isMobile={isMobile}
      />
      
      {followUpSuggestions.length > 0 && !isLoading && (
        <div className="flex flex-wrap gap-2 p-3 justify-center">
          {followUpSuggestions.map((suggestion, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => handleSuggestionClick(suggestion)}
              className="text-sm border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
            >
              {suggestion}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

// Export the wrapped component as ChatMessages to be used as a drop-in replacement
export const ChatMessages = FollowUpSuggestionsWrapper;
