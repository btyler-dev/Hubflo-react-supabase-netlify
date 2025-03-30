
import React, { useState, useEffect } from 'react';
import { ChatMessage } from './types';
import { Button } from '@/components/ui/button';
import { FollowUpSuggestions, parseFollowUpSuggestions, processMessageContent } from './FollowUpSuggestions';
import ChatMessageBubble from './ChatMessageBubble';

type ChatMessagesProps = {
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

// Extend the ChatMessage type to include the optional displayContent property
type ProcessedChatMessage = ChatMessage & {
  displayContent?: string;
};

// Type for the pending message to ensure it has correct 'type' value
type PendingMessage = {
  type: 'user';
  content: string;
  timestamp: string;
};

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
}: ChatMessagesProps) => {
  // State to track if a suggestion was just clicked
  const [pendingSuggestion, setPendingSuggestion] = useState<string | null>(null);
  
  // Find the last agent message to extract suggestions from
  const lastAgentMessage = [...chatMessages].reverse().find(msg => msg.type === 'agent');
  
  // Process messages to remove suggestion tags from the displayed content
  const processedMessages: ProcessedChatMessage[] = chatMessages.map(msg => {
    if (msg.type === 'agent') {
      return {
        ...msg,
        displayContent: processMessageContent(msg)
      };
    }
    return msg;
  });

  // Log message counts for debugging
  useEffect(() => {
    console.log("[ChatMessages] Current messages:", { 
      rawCount: chatMessages.length, 
      processedCount: processedMessages.length,
      pendingSuggestion: !!pendingSuggestion,
      agentName: agent?.name
    });
  }, [chatMessages, processedMessages, pendingSuggestion, agent]);

  // Add the pending suggestion as a user message if there is one
  const displayMessages = pendingSuggestion 
    ? [...processedMessages, {
        type: 'user' as const,
        content: pendingSuggestion,
        timestamp: new Date().toISOString()
      } as PendingMessage]
    : processedMessages;
  
  const handleSuggestionClick = (suggestion: string) => {
    console.log("[ChatMessages] Suggestion clicked:", suggestion);
    
    // Set the pending suggestion to show it immediately in the UI
    setPendingSuggestion(suggestion);
    
    // Call the onSendMessage prop with the suggestion text
    onSendMessage(suggestion);
    
    // Reset pendingSuggestion when isLoading changes to false
    // This will be handled in the useEffect
  };
  
  // Reset pendingSuggestion when loading state changes
  useEffect(() => {
    if (!isLoading && pendingSuggestion) {
      console.log("[ChatMessages] Resetting pending suggestion due to loading change");
      setPendingSuggestion(null);
    }
  }, [isLoading, pendingSuggestion]);
  
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {displayMessages.length === 0 && !isLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">
              Start a conversation with {agent?.name || "the AI"}
            </p>
          </div>
        ) : (
          displayMessages.map((message, index) => (
            <ChatMessageBubble
              key={index}
              content={
                message.type === 'agent' && 'displayContent' in message 
                  ? message.displayContent || message.content
                  : message.content
              }
              type={message.type}
              agent={agent}
              isLoading={isLoading && index === displayMessages.length - 1 && index === processedMessages.length}
              brandColor={brandColor}
            />
          ))
        )}
        
        {(isLoading || pendingSuggestion) && (
          <ChatMessageBubble
            content=""
            type="agent"
            agent={agent}
            isLoading={true}
          />
        )}
      </div>
      
      {lastAgentMessage && !isLoading && !pendingSuggestion && (
        <FollowUpSuggestions
          lastAgentMessage={lastAgentMessage}
          onSuggestionClick={handleSuggestionClick}
          brandColor={brandColor}
        />
      )}
    </div>
  );
};

// Export the wrapped component
export { ChatMessages };
