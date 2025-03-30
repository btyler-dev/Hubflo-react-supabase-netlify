
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { useChatState } from "@/hooks/use-chat-state";
import { AgentPreviewProps } from "../chat/types";
import { ChatHeader } from "../chat/ChatHeader";
import { ChatMessages } from "../chat/ChatMessages";
import { ChatInput } from "../chat/ChatInput";
import KnowledgeDebugPanel from "@/components/agent/debug/KnowledgeDebugPanel";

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
          <div className="w-full px-4 pt-4 bg-white dark:bg-background">
            <div className="banner-container rounded-lg overflow-hidden">
              <img 
                src={organization.banner_url} 
                alt={`${organization.name || 'Organization'} banner`}
                className="w-full object-cover"
                style={{ maxHeight: '120px' }}
              />
            </div>
          </div>
        )}
        
        <ChatMessages 
          chatMessages={chatMessages}
          isLoading={isLoading}
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          textColor="#000000" // Set to black for agent messages
          isPublic={isPublic}
          isMobile={isMobile}
        />
        
        <ChatInput 
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
          isPublic={isPublic}
          isMobile={isMobile}
          brandColor={brandColor}
          onReset={isPublic ? handleResetConversation : undefined} // Only show reset button in public mode
          canReset={canResetConversation}
        />
      </div>
    );
  };

  if (isPublic) {
    return (
      <div className={`h-full flex flex-col ${isMobile ? 'p-0' : ''}`} style={{ background: brandOpacityColor }}>
        {renderChatInterface()}
        {/* Only show debug panel in development and NOT in public mode */}
        {process.env.NODE_ENV === 'development' && !isPublic && (
          <div className="mt-4 border-t pt-4">
            <KnowledgeDebugPanel organizationId={organization?.id} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full" style={{ background: brandOpacityColor }}>
      <div className="h-full">
        {renderChatInterface()}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-4 border-t pt-4">
            <KnowledgeDebugPanel organizationId={organization?.id} />
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentPreviewTab;
