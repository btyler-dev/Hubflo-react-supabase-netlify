import React from "react";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { useChatContext } from "@/hooks/useChatContext";
import { ThankYouScreen } from "@/components/agent/chat/ThankYouScreen";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ConversationStarters } from "@/components/agent/chat/ConversationStarters";
import { Tables } from "@/types/database.types";
import { AgentChatUser } from "@/components/agent/chat/types";
import { PublicAgentNavBar } from "@/components/agent/chat/PublicAgentNavBar";
import { FollowUpSuggestions } from '@/components/agent/chat/FollowUpSuggestions';
import { parseRichContent } from '@/utils/richContentParser';
import { useSearchParams } from "react-router-dom";

// Define custom organization type for UI-specific properties
type OrganizationWithUI = Tables<"organizations"> & {
  tagline?: string;
};

interface DesktopChatLayoutProps {
  agent: Tables<"agents">;
  organization?: OrganizationWithUI;
  brandColor: string;
  userInfo?: AgentChatUser;
  isConversationCompleted?: boolean;
  thankYouMessage?: string;
  onStartNew?: () => void;
  onResumeConversation?: () => void;
}

export const DesktopChatLayout: React.FC<DesktopChatLayoutProps> = ({
  agent,
  organization,
  brandColor,
  userInfo,
  isConversationCompleted = false,
  thankYouMessage = "",
  onStartNew,
  onResumeConversation
}) => {
  const {
    chatMessages,
    isLoading,
    handleSendMessage,
    handleResetConversation,
    canResetConversation,
    handleCloseConversation,
    textColor,
    conversationState
  } = useChatContext();
  
  const [searchParams] = useSearchParams();
  const hideNavBar = searchParams.get('hideNavBar') === 'true';

  // Use first name, unless it's an anonymous placeholder
  const rawFirstName = userInfo?.name?.split(' ')[0] || "";
  const isAnonymous = rawFirstName.toLowerCase().startsWith('anonymous');
  const firstName = isAnonymous || rawFirstName === "" ? "" : rawFirstName;

  // Show conversation starters if we're at the initial state
  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;

  // Get the last agent message for follow-up suggestions
  const lastAgentMessage = chatMessages.length > 0 
    ? [...chatMessages].reverse().find(m => m.type === "agent") 
    : null;
  
  // Extract follow-up suggestions and scheduling widgets
  const richContent = lastAgentMessage 
    ? parseRichContent(lastAgentMessage.content) 
    : { bottomContent: [], belowContent: [] };
  
  // Check if there's a scheduling widget
  const hasSchedulingWidget = richContent.belowContent?.some(item => item.type === 'SCHEDULING');
  
  // Combine all suggestions
  const followUpSuggestions = [
    ...richContent.bottomContent.filter(item => item.type === 'FOLLOWUP').map(item => item.content),
    ...(hasSchedulingWidget ? ["I've booked a slot"] : [])
  ];
  
  // Only show follow-ups if they exist and we're not showing conversation starters
  const showFollowUps = followUpSuggestions.length > 0 && !showConversationStarters;

  // Create gradient background based on brand color
  const getGradientBackground = () => {
    // Create a light version of the brand color for gradient end (white)
    return `linear-gradient(to bottom, ${brandColor}20 0%, #ffffff 100%)`;
  };

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      {/* Navbar - only shown if not explicitly hidden */}
      {!hideNavBar && (
        <PublicAgentNavBar 
          organization={organization}
          agent={agent}
          brandColor={brandColor}
        />
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Chat Messages */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white">
          {isConversationCompleted ? (
            <ThankYouScreen
              message={thankYouMessage}
              brandColor={brandColor}
              textColor={textColor}
              onStartNew={onStartNew}
              onResumeConversation={onResumeConversation}
            />
          ) : (
            <>
              {/* Scrollable chat area */}
              <div className="flex-1 overflow-y-auto">
                {/* Welcome section with full-width background */}
                <div style={{ background: getGradientBackground() }}>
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
                </div>

                {/* Chat messages */}
                <div className="p-4">
                  <div className="max-w-[770px] mx-auto">
                    <ChatMessages
                      chatMessages={chatMessages}
                      isLoading={isLoading}
                      agent={agent}
                      organization={organization}
                      brandColor={brandColor}
                      textColor={textColor}
                      isPublic={true}
                      isMobile={false}
                      onSendMessage={handleSendMessage}
                      onCloseConversation={handleCloseConversation}
                    />
                  </div>
                </div>
              </div>

              {/* Bottom chat controls */}
              <div className="flex-none">
                {/* Conversation Starters - right aligned, no full-width border */}
                {showConversationStarters && (
                  <div className="max-w-[770px] mx-auto p-4">
                    <div className="flex justify-end">
                      <ConversationStarters
                        starters={agent.conversation_starters}
                        onStarterClick={handleSendMessage}
                        brandColor={brandColor}
                      />
                    </div>
                  </div>
                )}
                
                {/* Follow-up suggestions - right aligned, no full-width border */}
                {showFollowUps && (
                  <div className="max-w-[770px] mx-auto p-4">
                    <div className="flex justify-end">
                      <FollowUpSuggestions 
                        suggestions={followUpSuggestions} 
                        onSuggestionClick={handleSendMessage} 
                        brandColor={brandColor} 
                      />
                    </div>
                  </div>
                )}

                {/* Input Area - removed border-t */}
                <div className="p-4">
                  <div className="max-w-[770px] mx-auto">
                    <ChatInput
                      onSendMessage={handleSendMessage}
                      isLoading={isLoading}
                      brandColor={brandColor}
                      isPublic={true}
                      isMobile={false}
                      onReset={handleResetConversation}
                      canReset={canResetConversation}
                      isDisabled={false}
                      placeholder="Type your message..."
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      
      {/* Footer */}
      {organization?.legal_disclaimer && (
        <div className="px-4 py-2 text-center bg-gray-50 border-t">
          <p className="text-gray-500 text-xs">{organization.legal_disclaimer}</p>
        </div>
      )}
    </div>
  );
};
