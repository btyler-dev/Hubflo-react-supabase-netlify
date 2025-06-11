import React, { useState, useEffect } from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { MessageCircle } from 'lucide-react';
import { Tables } from '@/types/database.types';
import { sanitizeBrandColor } from '@/lib/utils';

interface ChatBubbleProps {
  agentId: string;
  greeting?: string;
  avatarUrl?: string;
  agentName?: string;
  brandColor?: string;
  organization?: Tables<"organizations">;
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
  const [avatarLoaded, setAvatarLoaded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [origin, setOrigin] = useState('');

  // Sanitize brand color to prevent CSS injection
  const safeBrandColor = sanitizeBrandColor(brandColor);

  // Bubble image priority: agent avatar -> org logo -> icon fallback (current logic is correct)
  const displayAvatar = avatarUrl || organization?.logo_url;
  
  // Title should always be organization name (following header rules)
  const displayName = organization?.name || agentName;

  // Set up mobile detection with resize listener
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Initial check (client-side only)
    if (typeof window !== 'undefined') {
      checkIsMobile();
      setOrigin(window.location.origin);
      
      // Add resize listener
      window.addEventListener('resize', checkIsMobile);
      
      return () => {
        window.removeEventListener('resize', checkIsMobile);
      };
    }
  }, []);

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

  // Consolidate sizing logic - mobile vs desktop
  const modalHeight = isMobile ? '100vh' : '80vh';
  const modalWidth = isMobile ? '100vw' : '33.33vw';

  // Determine container styles based on whether this is a preview or real bubble
  const containerStyles = isPreview
    ? "relative w-full" // For preview: full width within container
    : "fixed bottom-5 right-5 z-50"; // For actual bubble: fixed position

  // Generate gradient border color based on brand color
  const cssVarStyle = {
    "--brand-color": safeBrandColor,
    "--brand-color-light": `${safeBrandColor}33`, // Adding 33 for 20% opacity
  } as React.CSSProperties;

  return (
    <div className={`${containerStyles} flex flex-col items-end`} style={cssVarStyle}>
      {/* Chat Window */}
      {isOpen && (
        <div
          className={`chat-bubble-modal bg-white shadow-lg mb-6 flex flex-col transition-all duration-300 animate-scale-in overflow-hidden ${
            isMobile ? 'fixed inset-0 w-full h-full' : 'fixed'
          }`}
          style={{
            height: modalHeight,
            maxHeight: modalHeight,
            width: modalWidth,
            maxWidth: modalWidth,
            zIndex: 9999,
            borderRadius: isMobile ? '0' : '16px',
            bottom: isMobile ? '0' : '120px',
            right: isMobile ? '0' : '20px',
            top: isMobile ? '0' : 'auto',
            left: isMobile ? '0' : 'auto'
          }}
        >
          {/* Chat Content - iFrame */}
          <div className="w-full h-full overflow-hidden bg-white">
            <iframe
              src={`${origin}/${encodeURIComponent(organization?.agent_url)}/${agentId}?embed=true&embedBubble=true&hideNavBar=true`}
              className="w-full h-full border-none"
              title={`Chat with ${displayName}`}
              style={{ backgroundColor: 'white' }}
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
          className="avatar-container relative rounded-full shadow-lg p-0 overflow-visible transition-transform duration-200 ease-out hover:scale-110"
          style={{ width: '80px', height: '80px' }}
        >
          <div className="relative h-full w-full">
            <Avatar className="h-full w-full relative z-10">
              {displayAvatar && (
                <AvatarImage
                  src={displayAvatar}
                  alt={displayName}
                  onLoad={handleAvatarLoad}
                  onError={handleAvatarError}
                  className="z-10 object-contain"
                />
              )}
              <AvatarFallback
                style={{
                  backgroundColor: safeBrandColor,
                  color: (safeBrandColor === "#ffffff" || safeBrandColor === "#fff") ? "#000000" : "#ffffff",
                  position: 'relative',
                  zIndex: 10
                }}
              >
                <MessageCircle size={28} />
              </AvatarFallback>
            </Avatar>

            {/* Pulse animation element positioned around the avatar */}
            <span
              className="absolute inset-[-6px] rounded-full z-0"
              style={{
                backgroundColor: `${safeBrandColor}66`, // Using hex alpha for 40% opacity
                animation: 'avatar-pulse 2s infinite'
              }}
            ></span>
          </div>
        </button>
      </div>
    </div>
  );
};

export default ChatBubble;
