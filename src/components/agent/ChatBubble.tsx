
import React, { useState, useEffect } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { X } from 'lucide-react';

interface ChatBubbleProps {
  agentId: string;
  greeting?: string;
  avatarUrl?: string;
  agentName?: string;
  brandColor?: string;
  organization?: any;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  agentId,
  greeting = "Hi! How can I assist you?",
  avatarUrl,
  agentName = "Assistant",
  brandColor = "#060520",
  organization
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isGreetingVisible, setIsGreetingVisible] = useState(true);
  const [avatarLoaded, setAvatarLoaded] = useState(!!avatarUrl);
  
  // Prioritize organization info if available
  const displayName = organization?.name || agentName;
  const displayAvatar = organization?.logo_url || avatarUrl;

  // Helper function to check if a URL is external
  const isExternalUrl = (url: string | null): boolean => {
    if (!url) return false;
    return url.startsWith('http://') || url.startsWith('https://');
  };

  useEffect(() => {
    // Hide greeting after user opens chat once
    if (isOpen) {
      setIsGreetingVisible(false);
    }
  }, [isOpen]);

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  const handleAvatarLoad = () => {
    setAvatarLoaded(true);
  };

  const handleAvatarError = () => {
    console.warn('Failed to load avatar image');
    setAvatarLoaded(false);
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
            style={{ 
              backgroundColor: brandColor, 
              color: (brandColor === "#ffffff" || brandColor === "#fff") ? "#000000" : "#ffffff" 
            }}
          >
            <div className="flex items-center">
              <Avatar className="h-8 w-8 mr-2">
                {displayAvatar && (
                  <AvatarImage 
                    src={displayAvatar} 
                    alt={displayName}
                    onLoad={handleAvatarLoad}
                    onError={handleAvatarError}
                  />
                )}
                <AvatarFallback 
                  style={{ 
                    backgroundColor: brandColor,
                    color: (brandColor === "#ffffff" || brandColor === "#fff") ? "#000000" : "#ffffff"
                  }}
                >
                  {displayName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium">{displayName}</span>
            </div>
            <button 
              onClick={toggleChat}
              className="rounded-full p-1 hover:bg-white/20 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
          
          {/* Banner image below header if from organization */}
          {organization?.banner_url && (
            <div className="w-full h-20 overflow-hidden">
              <img 
                src={isExternalUrl(organization.banner_url) ? organization.banner_url : organization.banner_url}
                alt={`${organization.name || 'Organization'} banner`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  console.error("Failed to load banner image:", organization.banner_url);
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
            </div>
          )}
          
          {/* Chat Content - iFrame */}
          <div className="flex-1 overflow-hidden">
            <iframe 
              src={`${window.location.origin}/chat/${agentId}?embed=true`}
              className="w-full h-full border-none"
              title={`Chat with ${displayName}`}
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
            {displayAvatar && (
              <AvatarImage 
                src={displayAvatar} 
                alt={displayName}
                onLoad={handleAvatarLoad}
                onError={handleAvatarError}
              />
            )}
            <AvatarFallback 
              style={{ 
                backgroundColor: brandColor, 
                color: (brandColor === "#ffffff" || brandColor === "#fff") ? "#000000" : "#ffffff" 
              }}
            >
              {displayName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          {/* Pulse effect */}
          <span 
            className="absolute inset-0 rounded-full animate-pulse opacity-70" 
            style={{ 
              backgroundColor: brandColor, 
              animationDuration: '2s' 
            }}
          ></span>
        </button>
      </div>
    </div>
  );
};

export default ChatBubble;
