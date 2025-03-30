
import { useRef, useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChatMessage } from "./types";
import ReactMarkdown from 'react-markdown';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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
  onUserDataSubmit
}: ChatMessagesProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isLoading]);

  // Helper function to get initials from a name
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const handleSubmitUserInfo = () => {
    if (onUserDataSubmit) {
      onUserDataSubmit(visitorName, visitorEmail);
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
        isFirstInteraction && isPublic ? (
          <div className="space-y-4">
            {/* Welcome message as agent */}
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
              <div className="bg-muted p-4 rounded-2xl rounded-tl-none">
                <p className="mb-4">Welcome! Before we start chatting, could you please provide us with your name and email?</p>
                
                <div className="space-y-3">
                  <div>
                    <label htmlFor="visitor-name" className="block text-sm font-medium mb-1">
                      Your Name (optional)
                    </label>
                    <Input
                      id="visitor-name"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="visitor-email" className="block text-sm font-medium mb-1">
                      Your Email (optional)
                    </label>
                    <Input
                      id="visitor-email"
                      type="email"
                      value={visitorEmail}
                      onChange={(e) => setVisitorEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="w-full"
                    />
                  </div>
                  
                  <Button 
                    onClick={handleSubmitUserInfo}
                    className="w-full"
                    style={{ backgroundColor: brandColor }}
                  >
                    Start Chatting
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-20">
            Start a conversation to see how this agent responds.
          </div>
        )
      ) : (
        chatMessages.map((msg, index) => (
          <div 
            key={index} 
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
              } : {
                color: '#000000' // Keep agent message text black
              }}
            >
              {msg.type === 'agent' ? (
                <div className="prose prose-sm max-w-none text-black markdown-content">
                  <ReactMarkdown components={{
                    p: ({node, ...props}) => <p className="mb-2 last:mb-0 text-black" {...props}/>,
                    ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-2 space-y-1 text-black" {...props}/>,
                    ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-2 space-y-1 text-black" {...props}/>,
                    li: ({node, ...props}) => <li className="mb-1 text-black" {...props}/>,
                    h1: ({node, ...props}) => <h1 className="text-lg font-bold mb-2 text-black" {...props}/>,
                    h2: ({node, ...props}) => <h2 className="text-md font-bold mb-2 text-black" {...props}/>,
                    h3: ({node, ...props}) => <h3 className="text-sm font-bold mb-2 text-black" {...props}/>,
                    blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-gray-300 pl-2 italic my-2 text-black" {...props}/>
                  }}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="break-words text-white">{msg.content}</p>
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
        ))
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
