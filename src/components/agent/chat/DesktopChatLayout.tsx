import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Phone, Mail } from "lucide-react";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { useChatContext } from "@/hooks/useChatContext";
import { ThankYouScreen } from "@/components/agent/chat/ThankYouScreen";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ConversationStarters } from "@/components/agent/chat/ConversationStarters";
import { Tables } from "@/types/database.types";
import { AgentChatUser } from "@/components/agent/chat/types";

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

  // Get the first name of the user
  const firstName = userInfo?.name?.split(' ')[0] || "there";

  // Determine display name - prioritize organization name over agent name
  const displayName = organization?.name || agent?.agent_name || agent?.title || "Assistant";

  // Determine avatar - prioritize organization logo over agent avatar
  const avatarUrl = organization?.logo_url || agent?.avatar_url;

  // Show conversation starters if we're at the initial state
  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;

  // Create gradient background based on brand color
  const getGradientBackground = () => {
    // Create a light version of the brand color for gradient end (white)
    return `linear-gradient(to bottom, ${brandColor}20 0%, #ffffff 100%)`;
  };

  // Safely access contact info from organization's JSON
  const contactInfo = organization?.contact_info as Record<string, unknown> || {};
  const phone = typeof contactInfo.phone === 'string' ? contactInfo.phone : undefined;
  const email = typeof contactInfo.email === 'string' ? contactInfo.email : undefined;

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Left Sidebar */}
      <div
        className="w-64 flex-shrink-0 flex flex-col h-full py-4"
        style={{ backgroundColor: brandColor }}
      >
        {/* Organization/Agent Info */}
        <div className="px-4 py-4 flex flex-col items-center text-center mb-3">
          <Avatar className="h-20 w-20 mb-3 bg-white/20">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={displayName} className="p-1 bg-white" />
            ) : (
              <AvatarFallback className="text-white text-xl">
                {displayName.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            )}
          </Avatar>
          <h1 className="text-white text-xl font-semibold mt-2">{displayName}</h1>
          {organization?.tagline && (
            <p className="text-white/80 text-sm mt-1">{organization.tagline}</p>
          )}
        </div>

        {/* Contact Tabs */}
        <div className="px-4 flex flex-col gap-2 mt-1">
          {phone && (
            <a
              href={`tel:${phone}`}
              className="flex items-center gap-2 text-white bg-white/10 hover:bg-white/20 transition-colors rounded-md px-4 py-2"
            >
              <Phone size={18} />
              <span>Call Us</span>
            </a>
          )}

          {email && (
            <a
              href={`mailto:${email}`}
              className="flex items-center gap-2 text-white bg-white/10 hover:bg-white/20 transition-colors rounded-md px-4 py-2"
            >
              <Mail size={18} />
              <span>Email Us</span>
            </a>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto px-4">
          {organization?.legal_disclaimer && (
            <p className="text-white/60 text-xs">{organization.legal_disclaimer}</p>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header/Welcome Section with gradient background */}
        <div
          className="flex flex-col items-center justify-center p-8 min-h-[200px]"
          style={{ background: getGradientBackground() }}
        >
          {/* Banner - show if organization has a banner image with max height */}
          {organization?.banner_url && (
            <div className="max-w-[770px] w-full mb-5">
              <img
                src={organization.banner_url}
                alt="Organization Banner"
                className="w-full rounded-[7px] h-auto object-cover max-h-[140px]"
              />
            </div>
          )}

          <div className="text-center">
            <h2 className="text-2xl font-bold flex items-center justify-center gap-2 mb-1">
              <span className="text-gray-800">Hi, </span>
              <span style={{ color: brandColor }}>{firstName}</span>
              <span className="text-xl">👋</span>
            </h2>
            <p className="text-lg text-gray-600">How can I help you today?</p>
          </div>
        </div>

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
              <div className="flex-1 overflow-y-auto p-4">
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

              {/* Conversation Starters */}
              {showConversationStarters && (
                <div className="max-w-[770px] mx-auto w-full">
                  <ConversationStarters
                    starters={agent.conversation_starters}
                    onStarterClick={handleSendMessage}
                    brandColor={brandColor}
                  />
                </div>
              )}

              {/* Input Area */}
              <div className="p-4 border-t">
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};
