
import React, { useState, useEffect } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { X } from 'lucide-react';

interface ChatBubbleProps {
  agentId: string;
  greeting?: string;
  avatarUrl?: string;
  agentName?: string;
  brandColor?: string;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  agentId,
  greeting = "Hi! How can I assist you?",
  avatarUrl,
  agentName = "Assistant",
  brandColor = "#060520"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isGreetingVisible, setIsGreetingVisible] = useState(true);

  useEffect(() => {
    // Hide greeting after user opens chat once
    if (isOpen) {
      setIsGreetingVisible(false);
    }
  }, [isOpen]);

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div 
          className="bg-white rounded-lg shadow-lg mb-4 w-full max-w-[370px] flex flex-col transition-all duration-300 animate-scale-in"
          style={{ height: '70vh', maxHeight: '600px' }}
        >
          {/* Chat Header */}
          <div 
            className="p-4 rounded-t-lg flex items-center justify-between"
            style={{ backgroundColor: brandColor, color: brandColor === "#ffffff" ? "#000000" : "#ffffff" }}
          >
            <div className="flex items-center">
              <Avatar className="h-8 w-8 mr-2">
                <AvatarImage src={avatarUrl} alt={agentName} />
                <AvatarFallback style={{ backgroundColor: brandColor }}>
                  {agentName.substring(0, 2)}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium">{agentName}</span>
            </div>
            <button 
              onClick={toggleChat}
              className="rounded-full p-1 hover:bg-white/20 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
          
          {/* Chat Content - iFrame */}
          <div className="flex-1 overflow-hidden">
            <iframe 
              src={`${window.location.origin}/chat/${agentId}?embed=true`}
              className="w-full h-full border-none"
              title={`Chat with ${agentName}`}
            />
          </div>
        </div>
      )}

      {/* Floating Button with Greeting */}
      <div className="relative">
        {isGreetingVisible && !isOpen && (
          <div className="absolute bottom-full right-0 mb-2 bg-white rounded-xl py-2 px-4 shadow-md animate-fade-in max-w-[240px]">
            <p className="text-gray-800 text-sm">{greeting}</p>
            <div className="absolute bottom-[-8px] right-4 h-4 w-4 bg-white transform rotate-45"></div>
          </div>
        )}

        <button
          onClick={toggleChat}
          className="relative rounded-full shadow-lg p-0 overflow-hidden"
          style={{ backgroundColor: brandColor, width: '60px', height: '60px' }}
        >
          <Avatar className="h-full w-full">
            <AvatarImage src={avatarUrl} alt={agentName} />
            <AvatarFallback style={{ backgroundColor: brandColor, color: brandColor === "#ffffff" ? "#000000" : "#ffffff" }}>
              {agentName.substring(0, 2)}
            </AvatarFallback>
          </Avatar>
          
          {/* Pulse effect */}
          <span className="absolute inset-0 rounded-full animate-pulse opacity-70" 
                style={{ backgroundColor: brandColor, animationDuration: '2s' }}></span>
        </button>
      </div>
    </div>
  );
};

export default ChatBubble;
