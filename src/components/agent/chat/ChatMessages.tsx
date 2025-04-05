
import React from 'react';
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
            <ChatMessageBubble
              key={index}
              content={message.type === 'agent' && message.displayContent 
                ? message.displayContent 
                : message.content}
              type={message.type}
              agent={agent}
              isLoading={isLoading && index === processedMessages.length - 1 && message.type === 'agent'}
              brandColor={brandColor}
            />
          ))
        )}
        
        {/* Show typing indicator when loading a response */}
        {isLoading && (
          <div className="flex items-start">
            <div 
              className="flex items-center p-3 rounded-lg max-w-[80%] bg-secondary/30"
              style={{
                borderRadius: "18px"
              }}
            >
              <div className="typing-animation flex space-x-1">
                <div className="dot w-2 h-2 bg-muted-foreground rounded-full animate-bounce" 
                     style={{ animationDelay: "0ms" }}></div>
                <div className="dot w-2 h-2 bg-muted-foreground rounded-full animate-bounce" 
                     style={{ animationDelay: "150ms" }}></div>
                <div className="dot w-2 h-2 bg-muted-foreground rounded-full animate-bounce" 
                     style={{ animationDelay: "300ms" }}></div>
              </div>
            </div>
          </div>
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
