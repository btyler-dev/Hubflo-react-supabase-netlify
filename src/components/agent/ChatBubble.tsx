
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
  isPreview?: boolean;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  agentId,
  greeting = "Hi! How can I assist you?",
  avatarUrl,
  agentName = "Assistant",
  brandColor = "#060520",
  organization,
  isPreview = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isGreetingVisible, setIsGreetingVisible] = useState(true);
  const [avatarLoaded, setAvatarLoaded] = useState(!!avatarUrl);
  
  // Prioritize organization info if available
  const displayName = organization?.name || agentName;
  const displayAvatar = organization?.logo_url || avatarUrl;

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

  // Determine container styles based on whether this is a preview or real bubble
  const containerStyles = isPreview 
    ? "relative w-full" // For preview: full width within container
    : "fixed bottom-5 right-5 z-50"; // For actual bubble: fixed position

  // Calculate the increased height (40% more than original)
  const previewHeight = isPreview ? '588px' : '70vh'; // 420px * 1.4 = 588px
  const maxPreviewHeight = isPreview ? '588px' : '840px'; // 600px * 1.4 = 840px
  
  // Generate gradient border color based on brand color
  const cssVarStyle = {
    "--brand-color": brandColor,
    "--brand-color-light": `${brandColor}33`, // Adding 33 for 20% opacity
  } as React.CSSProperties;

  return (
    <div className={`${containerStyles} flex flex-col items-end`} style={cssVarStyle}>
      {/* Chat Window */}
      {isOpen && (
        <div 
          className="chat-bubble-modal bg-white shadow-lg mb-4 w-full flex flex-col transition-all duration-300 animate-scale-in overflow-hidden animated-border"
          style={{ 
            height: previewHeight, 
            maxHeight: maxPreviewHeight,
            borderRadius: '16px', 
            boxShadow: 'rgba(0, 0, 0, 0.16) 0px 5px 40px',
            zIndex: 9999
          }}
        >
          {/* Chat Content - iFrame */}
          <div className="w-full h-full overflow-hidden">
            <iframe 
              src={`${window.location.origin}/chat/${agentId}?embed=true&hideHeader=true`}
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
