
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useChatState } from "@/hooks/use-chat-state";
import { AgentPreviewProps } from "../chat/types";
import { ChatHeader } from "../chat/ChatHeader";
import { ChatMessages } from "../chat/ChatMessages";
import { ChatInput } from "../chat/ChatInput";
import { ResetButton } from "../chat/ResetButton";

const AgentPreviewTab = ({ 
  agent, 
  organization, 
  isPublic = false, 
  onError, 
  brandColor: propBrandColor, 
  hideHeader = false 
}: AgentPreviewProps) => {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  
  const brandColor = propBrandColor || organization?.brand_color || "#060520";
  console.log("Using brand color in AgentPreviewTab:", brandColor);
  const textColor = (brandColor === "#ffffff" || brandColor === "#fff") ? "#000000" : "#ffffff";
  const brandOpacityColor = `${brandColor}17`;

  const {
    chatMessages,
    isLoading,
    canResetConversation,
    handleSendMessage,
    handleResetConversation
  } = useChatState(agent, organization, isPublic, onError);

  const renderChatInterface = () => {
    return (
      <div className={`flex flex-col ${isPublic ? 'h-full' : 'h-full'}`}>
        {!hideHeader && (
          <ChatHeader 
            agent={agent} 
            organization={organization} 
            brandColor={brandColor} 
            isPublic={isPublic} 
          />
        )}
        
        {/* Banner section - displayed only if organization has a banner URL */}
        {organization?.banner_url && (
          <div className="w-full banner-container">
            <img 
              src={organization.banner_url} 
              alt={`${organization.name || 'Organization'} banner`}
              className="w-full object-cover"
              style={{ maxHeight: '120px' }}
            />
          </div>
        )}
        
        <ChatMessages 
          chatMessages={chatMessages}
          isLoading={isLoading}
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          textColor={textColor}
          isPublic={isPublic}
          isMobile={isMobile}
        />
        
        <ChatInput 
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
          isPublic={isPublic}
          isMobile={isMobile}
          brandColor={brandColor}
        />
      </div>
    );
  };

  if (isPublic) {
    return (
      <div className={`h-full flex flex-col ${isMobile ? 'p-0' : ''}`} style={{ background: brandOpacityColor }}>
        <ResetButton 
          onReset={handleResetConversation}
          isLoading={isLoading}
          canReset={canResetConversation}
          isMobile={false}
          isPublic={true}
          hideHeader={hideHeader}
        />
        
        {renderChatInterface()}
        
        <ResetButton 
          onReset={handleResetConversation}
          isLoading={isLoading}
          canReset={canResetConversation}
          isMobile={true}
          isPublic={true}
          hideHeader={hideHeader}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full" style={{ background: brandOpacityColor }}>
      <div className="h-full">
        {renderChatInterface()}
        <div className="p-4 bg-white">
          <Button 
            className="w-full" 
            onClick={handleResetConversation}
            disabled={isLoading || chatMessages.length === 0}
            style={{ backgroundColor: brandColor }}
          >
            <Play className="h-4 w-4 mr-2" />
            Reset Conversation
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AgentPreviewTab;
