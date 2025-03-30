
import { useRef, useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChatMessage } from "./types";
import ReactMarkdown from 'react-markdown';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

type ChatMessagesProps = {
  chatMessages: ChatMessage[];
  isLoading: boolean;
  agent: any;
  organization?: any;
  brandColor: string;
  textColor: string;
  isPublic?: boolean;
  isMobile?: boolean;
  isFirstInteraction?: boolean;
  onUserDataSubmit?: (name: string, email: string) => void;
  onSendMessage?: (message: string) => void;
};

export const ChatMessages = ({ 
  chatMessages, 
  isLoading, 
  agent, 
  organization, 
  brandColor, 
  textColor,
  isPublic,
  isMobile,
  isFirstInteraction = false,
  onUserDataSubmit,
  onSendMessage
}: ChatMessagesProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isLoading]);

  // Helper function to get initials from a name
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  // Function to extract follow-up suggestions from messages
  const extractFollowUps = (content: string) => {
    const followUps: string[] = [];
    const regex = /<f>(.*?)<\/f>/g;
    let match;
    
    while ((match = regex.exec(content)) !== null) {
      followUps.push(match[1]);
    }
    
    return followUps;
  };

  // Function to clean the message content by removing follow-up tags
  const cleanMessageContent = (content: string) => {
    return content.replace(/<f>.*?<\/f>/g, '');
  };

  const handleFollowUpClick = (suggestion: string) => {
    if (onSendMessage) {
      onSendMessage(suggestion);
    }
  };

  const legalNotice = organization?.legal_notice || "By using this AI assistant, you agree to our Terms of Service and OpenAI's Terms of Use.\n\nThis assistant might generate inaccurate information and does not have access to your personal or confidential data.";

  return (
    <div className={`flex-1 overflow-y-auto p-4 space-y-4 bg-white dark:bg-background ${
      isPublic && isMobile ? 'pt-20 pb-20' : ''
    }`}>
      {/* Legal notice at the top of the chat, but scrollable */}
      {legalNotice && (
        <div className="text-xs text-gray-500 dark:text-gray-400 border-b dark:border-gray-700 pb-2 mb-4">
          {legalNotice.split('\n\n').map((paragraph, index) => (
            <p key={index} className="mb-1 last:mb-0">{paragraph}</p>
          ))}
        </div>
      )}
      
      {chatMessages.length === 0 ? (
        <div className="text-center text-muted-foreground py-20">
          Start a conversation to see how this agent responds.
        </div>
      ) : (
        chatMessages.map((msg, index) => {
          // Extract follow-up suggestions for agent messages
          const followUps = msg.type === 'agent' ? extractFollowUps(msg.content) : [];
          // Clean the message content for display
          const cleanContent = msg.type === 'agent' ? cleanMessageContent(msg.content) : msg.content;
          
          return (
            <div key={index} className="space-y-2">
              <div 
                className={`flex gap-2 items-start ${msg.type === 'user' ? 'justify-end w-full' : 'max-w-[85%]'}`}
              >
                {msg.type === 'agent' && (
                  <div className="flex-shrink-0 mt-1">
                    <Avatar className="h-8 w-8">
                      {agent.avatar_url ? (
                        <AvatarImage 
                          src={agent.avatar_url} 
                          alt={agent.agent_name || agent.title} 
                        />
                      ) : organization?.logo_url ? (
                        <AvatarImage 
                          src={organization.logo_url} 
                          alt={organization.name || "Organization"} 
                        />
                      ) : (
                        <AvatarFallback 
                          style={{ backgroundColor: brandColor }}
                          className="text-white"
                        >
                          {getInitials(organization?.name || agent.agent_name || agent.title)}
                        </AvatarFallback>
                      )}
                    </Avatar>
                  </div>
                )}
                <div 
                  className={`p-3 rounded-2xl ${
                    msg.type === 'user' 
                      ? 'bg-primary text-primary-foreground rounded-tr-none' 
                      : 'bg-muted rounded-tl-none'
                  } relative group`}
                  style={msg.type === 'user' ? {
                    backgroundColor: brandColor,
                    color: "#FFFFFF" // Set user message text to white
                  } : {}}
                >
                  {msg.type === 'agent' ? (
                    <div className="prose prose-sm max-w-none markdown-content">
                      <ReactMarkdown components={{
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0 text-gray-800" {...props}/>,
                        ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-2 space-y-1 text-gray-800" {...props}/>,
                        ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-2 space-y-1 text-gray-800" {...props}/>,
                        li: ({node, ...props}) => <li className="mb-1 text-gray-800" {...props}/>,
                        h1: ({node, ...props}) => <h1 className="text-lg font-bold mb-2 text-gray-800" {...props}/>,
                        h2: ({node, ...props}) => <h2 className="text-md font-bold mb-2 text-gray-800" {...props}/>,
                        h3: ({node, ...props}) => <h3 className="text-sm font-bold mb-2 text-gray-800" {...props}/>,
                        blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-gray-300 pl-2 italic my-2 text-gray-800" {...props}/>
                      }}>
                        {cleanContent}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="break-words text-white">{cleanContent}</p>
                  )}
                  {/* Timestamp - only visible on hover */}
                  <div className="text-xs opacity-0 group-hover:opacity-70 absolute bottom-1 right-2 transition-opacity duration-200">
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ''}
                  </div>
                </div>
                {msg.type === 'user' && (
                  <div className="invisible w-8 flex-shrink-0"></div>
                )}
              </div>
              
              {/* Follow-up suggestion buttons */}
              {followUps.length > 0 && msg.type === 'agent' && (
                <div className="flex flex-wrap gap-2 ml-10 mt-2">
                  {followUps.slice(0, 3).map((suggestion, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-1 text-xs bg-white border-gray-300 hover:bg-gray-50 text-gray-700"
                      onClick={() => handleFollowUpClick(suggestion)}
                    >
                      {suggestion}
                      <ArrowRight size={12} />
                    </Button>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
      {isLoading && (
        <div className="flex gap-2 items-start max-w-[85%]">
          <div className="flex-shrink-0 mt-1">
            <Avatar className="h-8 w-8">
              {agent.avatar_url ? (
                <AvatarImage 
                  src={agent.avatar_url} 
                  alt={agent.agent_name || agent.title} 
                />
              ) : organization?.logo_url ? (
                <AvatarImage 
                  src={organization.logo_url} 
                  alt={organization.name || "Organization"} 
                />
              ) : (
                <AvatarFallback 
                  style={{ backgroundColor: brandColor }}
                  className="text-white"
                >
                  {getInitials(organization?.name || agent.agent_name || agent.title)}
                </AvatarFallback>
              )}
            </Avatar>
          </div>
          <div className="bg-muted p-3 rounded-2xl rounded-tl-none">
            <div className="flex space-x-2">
              <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};
