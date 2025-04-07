
import { useState, useEffect } from "react";
import { useConversationInitialization } from "@/hooks/chat/useConversationInitialization";
import { useMessageHandling } from "@/hooks/chat/useMessageHandling";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { useConversationAutoClose } from "@/hooks/chat/useConversationAutoClose";
import { ChatHeader } from "@/components/agent/chat/ChatHeader";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { ThankYouScreen } from "@/components/agent/chat/ThankYouScreen";
import { supabase } from "@/integrations/supabase/client";

type AgentPreviewTabProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  textColor?: string;
  hideHeader?: boolean;
  isMobile?: boolean;
  userInfo?: { name?: string; email?: string } | null;
};

const AgentPreviewTab = ({ 
  agent, 
  organization, 
  isPublic = false, 
  onError,
  brandColor,
  textColor = "#FFFFFF",
  hideHeader = false,
  isMobile = false,
  userInfo = null
}: AgentPreviewTabProps) => {
  console.log("AgentPreviewTab rendering with userInfo:", userInfo);
  
  // Get the actual brand color from organization if available
  const actualBrandColor = (organization?.brand_color || brandColor || "#060520");
  
  // Pass through the user data that came from the authentication page
  const {
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId,
    agentChatUser,
    setAgentChatUser,
    isFirstInteraction,
    setIsFirstInteraction
  } = useConversationInitialization(
    agent, 
    organization, 
    isPublic,
    userInfo, // This is the user data from the auth page
    onError
  );

  const { isLoading, handleSendMessage, conversationState } = useMessageHandling(
    agent,
    organization,
    isPublic,
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    previousResponseId,
    setPreviousResponseId,
    agentChatUser,
    setAgentChatUser,
    setIsFirstInteraction,
    onError
  );

  const { canResetConversation, handleResetConversation } = useConversationReset(
    agent,
    isPublic,
    isLoading,
    chatMessages,
    setChatMessages,
    conversationId,
    setConversationId,
    setPreviousResponseId
  );
  
  // Set up auto-closing monitoring
  useConversationAutoClose(conversationId, conversationState === 'open');

  // Display welcome message when chat is initialized
  const [hasDisplayedWelcome, setHasDisplayedWelcome] = useState(false);
  
  useEffect(() => {
    // Only show welcome message if:
    // 1. We haven't displayed it yet
    // 2. We have user info (for public chats) or it's not a public chat
    // 3. Chat is empty
    // 4. Agent has a welcome message
    // 5. Not loading
    if (
      !hasDisplayedWelcome && 
      ((isPublic && userInfo && agentChatUser) || !isPublic) && 
      chatMessages.length === 0 && 
      agent?.welcome_message && 
      !isLoading
    ) {
      console.log("Displaying welcome message:", agent.welcome_message);
      
      // Mark as displayed immediately to prevent double-display
      setHasDisplayedWelcome(true);
      
      // Add welcome message as agent message directly to chat
      setChatMessages([{
        type: 'agent',
        content: agent.welcome_message,
        timestamp: new Date().toISOString()
      }]);
    }
  }, [agent, chatMessages.length, isLoading, hasDisplayedWelcome, isPublic, userInfo, agentChatUser, setChatMessages]);

  // Debug to help diagnose issues
  useEffect(() => {
    console.log("AgentPreviewTab state:", {
      isFirstInteraction,
      userInfo,
      agentChatUser,
      conversationId,
      brandColor: actualBrandColor,
      messageCount: chatMessages.length,
      hasDisplayedWelcome,
      agentWelcomeMessage: agent?.welcome_message,
      conversationState
    });
  }, [isFirstInteraction, userInfo, agentChatUser, conversationId, actualBrandColor, chatMessages.length, hasDisplayedWelcome, agent, conversationState]);

  // Manual conversation closing handler
  const handleCloseConversation = async () => {
    if (!conversationId) return;
    
    try {
      // Update conversation state to 'completed' in the database
      await supabase
        .from('conversations')
        .update({ 
          state: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);
      
      // Call the extract-form-fields function
      if (conversationId) {
        try {
          console.log("Manual closing: Calling extract-form-fields function");
          const { data, error } = await supabase.functions.invoke('extract-form-fields', {
            body: {
              conversationId,
              agentId: agent.id
            }
          });
          
          if (error) {
            console.error("Error extracting form fields:", error);
          } else {
            console.log("Form fields extracted successfully:", data);
          }
        } catch (err) {
          console.error("Error calling extract-form-fields:", err);
        }
      }
      
      // Add a system message indicating the conversation was manually closed
      setChatMessages(prev => [
        ...prev,
        {
          type: 'system',
          content: 'Conversation completed and submitted',
          timestamp: new Date().toISOString()
        }
      ]);
      
      // Set conversation state to completed
      conversationState === 'completed';
      
      // Show thank you screen
      setTimeout(() => {
        handleResetConversation();
      }, 2000);
      
    } catch (error) {
      console.error("Error closing conversation:", error);
      if (onError) {
        onError("Failed to close conversation. Please try again.");
      }
    }
  };

  // Display conversation starters
  const showConversationStarters = chatMessages.length === 1 && agent?.conversation_starters?.length > 0;
  
  // Check if the conversation is completed
  const isConversationCompleted = conversationState === 'completed';
  
  // Default thank you message
  const defaultThankYouMessage = "This conversation has been completed. Start a new conversation if you need further assistance.";
  
  // Get thank you message from agent or use default
  const thankYouMessage = agent?.thank_you_message || defaultThankYouMessage;

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-white" style={{ 
      "--primary": actualBrandColor,
      "--primary-foreground": (actualBrandColor === "#ffffff" || actualBrandColor === "#fff") 
        ? "#000000" 
        : "#ffffff"
    } as React.CSSProperties}>
      {!hideHeader && (
        <div className="sticky top-0 z-10">
          <ChatHeader 
            agent={agent} 
            brandColor={actualBrandColor}
            isPublic={isPublic}
            organization={organization}
          />
        </div>
      )}

      {isConversationCompleted ? (
        <ThankYouScreen 
          message={thankYouMessage}
          brandColor={actualBrandColor}
          textColor={textColor}
          onStartNew={handleResetConversation}
        />
      ) : (
        <>
          <div className="flex-1 overflow-y-auto">
            <ChatMessages 
              chatMessages={chatMessages} 
              isLoading={isLoading} 
              agent={agent}
              organization={organization}
              brandColor={actualBrandColor}
              textColor={textColor}
              isPublic={isPublic}
              isMobile={isMobile}
              onSendMessage={handleSendMessage}
              onCloseConversation={handleCloseConversation}
            />
          </div>

          {/* Conversation starters */}
          {showConversationStarters && (
            <div className="flex flex-wrap gap-2 p-3 justify-center">
              {agent.conversation_starters.map((starter: string, index: number) => (
                <button
                  key={index}
                  onClick={() => handleSendMessage(starter)}
                  className="text-sm border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 px-3 py-1 rounded-lg"
                  style={{
                    borderColor: `${actualBrandColor}50`,
                    color: actualBrandColor
                  }}
                >
                  {starter}
                </button>
              ))}
            </div>
          )}

          <div className="p-4 border-t flex items-center gap-2">
            <ChatInput
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              brandColor={actualBrandColor}
              isPublic={isPublic}
              isMobile={isMobile}
              onReset={handleResetConversation}
              canReset={canResetConversation}
              isDisabled={false}
              placeholder="Type your message..."
            />
          </div>

          {chatMessages.length > 1 && !isPublic && (
            <ResetButton
              onReset={handleResetConversation}
              isLoading={isLoading}
              canReset={canResetConversation}
              brandColor={actualBrandColor}
            />
          )}
        </>
      )}
    </div>
  );
};

export default AgentPreviewTab;
