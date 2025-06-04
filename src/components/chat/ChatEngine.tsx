import React, { useState, useCallback, useEffect, useMemo } from "react";
import { Tables } from "@/types/database.types";
import { ChatProvider } from "@/contexts/ChatContext";
import { useChatContext } from "@/hooks/useChatContext";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { ConversationStarters } from "@/components/agent/chat/ConversationStarters";
import { FollowUpSuggestions } from "@/components/agent/chat/FollowUpSuggestions";
import { parseRichContent, filterRichContentByCapabilities } from "@/utils/richContentParser";
import { supabase } from "@/integrations/supabase/client";
import { useSearchParams } from "react-router-dom";
import { sanitizeBrandColor } from "@/lib/utils";

// Types
interface UnifiedChatEngineProps {
  // Context
  mode: 'internal' | 'external';
  layout: 'fullpage' | 'widget';
  
  // Header configuration  
  headerType: 'none' | 'basic' | 'withClose';
  onClose?: () => void;
  
  // Splash page configuration
  showSplash?: boolean;
  
  // Layout options
  isEmbedded?: boolean;
  constrainWidth?: boolean;
  isMobile?: boolean;
  
  // Data
  agent: Tables<"agents">;
  organization?: Tables<"organizations">;
  userInfo?: { name?: string; email?: string; id?: string } | null;
  
  // Callbacks
  onError?: (message: string) => void;
  brandColor?: string;
  textColor?: string;
}

// Splash Section Component
const SplashSection: React.FC<{
  organization?: Tables<"organizations">;
  userInfo?: { name?: string; email?: string; id?: string } | null;
  brandColor: string;
}> = ({ organization, userInfo, brandColor }) => {
  // Use first name, unless it's an anonymous placeholder
  const rawFirstName = userInfo?.name?.split(' ')[0] || "";
  const isAnonymous = rawFirstName.toLowerCase().startsWith('anonymous');
  const firstName = isAnonymous || rawFirstName === "" ? "" : rawFirstName;

  return (
    <div className="max-w-[770px] mx-auto p-8">
      {/* Banner - show if organization has a banner image */}
      {organization?.banner_url && (
        <div className="w-full mb-5">
          <img
            src={organization.banner_url}
            alt="Organization Banner"
            className="w-full rounded-[7px] h-auto object-cover max-h-[140px]"
          />
        </div>
      )}

      <div className="text-center">
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2 mb-1">
          <span className="text-gray-800">Hi </span>
          {firstName ? (
            <>
              <span style={{ color: brandColor }}>{firstName}</span>
              <span className="text-xl">👋</span>
            </>
          ) : (
            <span style={{ color: brandColor }}>there 👋</span>
          )}
        </h2>
      </div>
    </div>
  );
};

// Chat Content Component (shared core)
const ChatContent: React.FC<{
  showSplash: boolean;
  layout: 'fullpage' | 'widget';
  constrainWidth: boolean;
  isMobile: boolean;
  isEmbedded: boolean;
  mode: 'internal' | 'external';
  organization?: Tables<"organizations">;
  userInfo?: { name?: string; email?: string; id?: string } | null;
  brandColor: string;
}> = ({ 
  showSplash, 
  layout, 
  constrainWidth, 
  isMobile, 
  isEmbedded, 
  mode,
  organization,
  userInfo,
  brandColor
}) => {
  const {
    agent,
    isPublic,
    chatMessages,
    isLoading,
    isConversationLoading,
    canResetConversation,
    handleSendMessage,
    handleResetConversation,
    handleCloseConversation,
    textColor,
    conversationId,
    hasMoreMessages,
    loadMoreMessages,
  } = useChatContext();

  // State for message pagination
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const handleLoadMoreMessages = async () => {
    if (loadMoreMessages && !isLoadingMore) {
      setIsLoadingMore(true);
      try {
        await loadMoreMessages();
      } catch (error) {
        console.error("Error loading more messages:", error);
      } finally {
        setIsLoadingMore(false);
      }
    }
  };

  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;

  const lastAgentMessage = [...chatMessages].reverse().find(m => m.type === "agent");

  // Parse rich content and filter based on agent capabilities
  const parsedContent = lastAgentMessage
    ? parseRichContent(lastAgentMessage.content)
    : { cleanContent: '', insideContent: [], bottomContent: [], belowContent: [] };
  const richContent = filterRichContentByCapabilities(parsedContent, agent);

  // Check if there's a scheduling widget
  const hasSchedulingWidget = richContent.belowContent?.some(item => item.type === 'SCHEDULING' || item.type === 'CALENDLY');

  // Add "I've booked a slot" suggestion only if there's a scheduling widget
  const followUpSuggestions = [
    ...richContent.bottomContent.filter(item => item.type === 'FOLLOWUP').map(item => item.content),
    ...(hasSchedulingWidget ? ["I've booked a slot"] : [])
  ];

  const showFollowUps = followUpSuggestions.length > 0 && !showConversationStarters;

  return (
    <div className="relative z-[1] flex flex-auto min-h-0 flex-col overflow-hidden">
      {/* Messages area - main scrollable container */}
      <div className="flex-auto min-h-0 overflow-y-auto bg-transparent">
        {showSplash ? (
          // External view: splash + messages together (like DesktopChatLayout)
          <div>
            {/* Splash section */}
            <SplashSection 
              organization={organization}
              userInfo={userInfo}
              brandColor={brandColor}
            />
            
            {/* Chat messages */}
            <div className="p-4">
              <div className={constrainWidth ? "max-w-[770px] mx-auto" : ""}>
                <ChatMessages
                  chatMessages={chatMessages}
                  isLoading={isLoading}
                  isConversationLoading={isConversationLoading}
                  agent={agent}
                  organization={organization}
                  brandColor={brandColor}
                  textColor={textColor}
                  isPublic={isPublic}
                  isMobile={isMobile}
                  onSendMessage={handleSendMessage}
                  onCloseConversation={handleCloseConversation}
                  hasMoreMessages={hasMoreMessages && !!conversationId}
                  onLoadMoreMessages={handleLoadMoreMessages}
                  isLoadingMore={isLoadingMore}
                />
              </div>
            </div>
          </div>
        ) : (
          // Internal view: just messages directly (like ChatContainer)
          <div className={constrainWidth ? "max-w-[770px] mx-auto" : ""}>
            <ChatMessages
              chatMessages={chatMessages}
              isLoading={isLoading}
              isConversationLoading={isConversationLoading}
              agent={agent}
              organization={organization}
              brandColor={brandColor}
              textColor={textColor}
              isPublic={isPublic}
              isMobile={isMobile}
              onSendMessage={handleSendMessage}
              onCloseConversation={handleCloseConversation}
              hasMoreMessages={hasMoreMessages && !!conversationId}
              onLoadMoreMessages={handleLoadMoreMessages}
              isLoadingMore={isLoadingMore}
            />
          </div>
        )}
      </div>

      {/* Fixed elements at the bottom */}
      <div className="relative z-[1] flex-none bg-transparent">
        {/* Conversation starters */}
        {showConversationStarters && (
          <div className={constrainWidth ? "max-w-[770px] mx-auto px-4 py-3" : "px-4 py-3"}>
            <div className="flex justify-end">
              <ConversationStarters
                starters={agent.conversation_starters}
                onStarterClick={handleSendMessage}
                brandColor={brandColor}
              />
            </div>
          </div>
        )}

        {/* Follow-up suggestions */}
        {showFollowUps && (
          <div className={constrainWidth ? "max-w-[770px] mx-auto px-4 py-3" : "px-4 py-3"}>
            <div className="flex justify-end">
              <FollowUpSuggestions 
                suggestions={followUpSuggestions} 
                onSuggestionClick={handleSendMessage} 
                brandColor={brandColor} 
              />
            </div>
          </div>
        )}

        {/* Input bar */}
        <div className={constrainWidth ? "max-w-[770px] mx-auto" : ""}>
          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            brandColor={brandColor}
            isPublic={isPublic}
            isMobile={isMobile}
            onReset={handleResetConversation}
            canReset={canResetConversation}
            isDisabled={false}
            placeholder="Type your message..."
          />
        </div>
      </div>

      {/* Only show floating reset button if not public and not already in input */}
      {chatMessages.length > 1 && !isPublic && !canResetConversation && (
        <ResetButton onReset={handleResetConversation} isLoading={isLoading} canReset={true} brandColor={brandColor} />
      )}

      {/* Powered by Hubflo - only show for public chats and if branding is enabled */}
      {isPublic && organization?.display_hubflo_branding !== false && (
        <div className="relative z-[1] px-4 py-2 text-center bg-gray-100 border-t">
          <a
            href="https://hubflo.com/agents"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center text-gray-400 text-xs hover:underline transition-all"
          >
            <div className="w-4 h-4 rounded-full overflow-hidden mr-1.5 flex-shrink-0">
              <img
                src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20squared%20hubflo.webp"
                alt="Hubflo Logo"
                className="w-full h-full object-cover"
              />
            </div>
            Powered by Hubflo
          </a>
        </div>
      )}
    </div>
  );
};

// Main Unified Chat Engine Component
const ChatEngineContent: React.FC<{
  mode: 'internal' | 'external';
  layout: 'fullpage' | 'widget';
  showSplash: boolean;
  constrainWidth: boolean;
  isMobile: boolean;
  isEmbedded: boolean;
  organization?: Tables<"organizations">;
  userInfo?: { name?: string; email?: string; id?: string } | null;
  brandColor: string;
}> = (props) => {
  const { organization } = useChatContext();

  // Background styling (unified for all views)
  const [searchParams] = useSearchParams();
  const isEmbeddedParam = searchParams.get('embed') === 'true' || searchParams.get('embedBubble') === 'true';
  const actualIsEmbedded = props.isEmbedded || isEmbeddedParam;

  // Create a more transparent version of the brand color - handle 3-digit hex codes properly and fix opacity
  const getTransparentBrandColor = (color: string) => {
    // Remove # if present
    const cleanColor = color.replace('#', '');
    
    // Check if it's a 3-digit hex code (like #fff or #abc)
    if (cleanColor.length === 3) {
      // Convert 3-digit to 6-digit hex
      const expandedColor = cleanColor.split('').map(char => char + char).join('');
      return `#${expandedColor}26`; // 26 = 15% opacity in hex (not 15)
    }
    
    // Check if it's a 6-digit hex code
    if (cleanColor.length === 6) {
      return `#${cleanColor}26`; // 26 = 15% opacity in hex (not 15)
    }
    
    // For other formats (rgb, rgba, named colors), use CSS rgba
    return `rgba(0, 0, 0, 0.15)`; // Fallback to black with opacity
  };

  // Sanitize brand color to prevent CSS injection
  const safeBrandColor = sanitizeBrandColor(props.brandColor);
  const transparentBrandColor = getTransparentBrandColor(safeBrandColor);

  const containerStyle: React.CSSProperties = {
    background: `linear-gradient(to bottom, ${transparentBrandColor} 0%, #ffffff 100%)`,
    height: actualIsEmbedded ? '100%' : '100dvh',
    width: actualIsEmbedded ? '100%' : 'auto',
    display: 'flex',
    flexDirection: 'column'
  };

  const hasCustomBackground = organization?.chat_background &&
    organization.chat_background !== 'default' &&
    organization.chat_background !== 'Default - Linear Background';

  const customBackgroundUrl = hasCustomBackground
    ? supabase.storage.from('image_library').getPublicUrl(`chat_backgrounds/${organization.chat_background}`).data.publicUrl
    : null;

  return (
    <div
      className={`relative flex ${props.layout === 'fullpage' ? 'h-[100dvh]' : 'h-full'} flex-col overflow-hidden bg-white`}
      style={containerStyle}
    >
      {/* Custom Background Overlay */}
      {hasCustomBackground && customBackgroundUrl && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: safeBrandColor,
            maskImage: `url(${customBackgroundUrl})`,
            WebkitMaskImage: `url(${customBackgroundUrl})`,
            maskSize: 'cover',
            WebkitMaskSize: 'cover',
            maskPosition: 'center center',
            WebkitMaskPosition: 'center center',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: 'cover',
            opacity: 0.06,
            zIndex: 0,
            pointerEvents: 'none',
          }}
        />
      )}

      <ChatContent {...props} organization={organization} />
    </div>
  );
};

// Main exported component
export const UnifiedChatEngine: React.FC<UnifiedChatEngineProps> = ({
  mode,
  layout,
  headerType,
  onClose,
  showSplash = false,
  isEmbedded = false,
  constrainWidth = false,
  isMobile = false,
  agent,
  organization,
  userInfo,
  onError,
  brandColor = "#060520",
  textColor = "#FFFFFF"
}) => {
  // Determine splash visibility based on mode and explicit prop
  const shouldShowSplash = showSplash || mode === 'external';

  return (
    <ChatProvider
      agent={agent}
      organization={organization}
      isPublic={mode === 'external'}
      onError={onError}
      brandColor={brandColor}
      textColor={textColor}
      userInfo={userInfo}
    >
      <div className="h-full w-full">
        <ChatEngineContent
          mode={mode}
          layout={layout}
          showSplash={shouldShowSplash}
          constrainWidth={constrainWidth}
          isMobile={isMobile}
          isEmbedded={isEmbedded}
          organization={organization}
          userInfo={userInfo}
          brandColor={brandColor}
        />
      </div>
    </ChatProvider>
  );
}; 