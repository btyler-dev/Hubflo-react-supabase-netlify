
import { useState, useEffect } from "react";
import { useConversationInitialization } from "@/hooks/chat/useConversationInitialization";
import { useMessageHandling } from "@/hooks/chat/useMessageHandling";
import { useConversationReset } from "@/hooks/chat/useConversationReset";
import { ChatHeader } from "@/components/agent/chat/ChatHeader";
import { ChatMessages } from "@/components/agent/chat/ChatMessages";
import { ChatInput } from "@/components/agent/chat/ChatInput";
import { ResetButton } from "@/components/agent/chat/ResetButton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

type AgentPreviewTabProps = {
  agent: any;
  organization?: any;
  isPublic?: boolean;
  onError?: (message: string) => void;
  brandColor?: string;
  textColor?: string;
  hideHeader?: boolean;
  isMobile?: boolean;
};

const AgentPreviewTab = ({ 
  agent, 
  organization, 
  isPublic = false, 
  onError,
  brandColor = "#060520",
  textColor = "#FFFFFF",
  hideHeader = false,
  isMobile = false
}: AgentPreviewTabProps) => {
  const [showContactDialog, setShowContactDialog] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  // Store user data but don't pass it until form is submitted
  const [userIdentificationData, setUserIdentificationData] = useState<{ name?: string; email?: string } | null>(null);

  // Only pass user data to hooks after user submits the form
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
    userIdentificationData,
    onError
  );

  const { isLoading, handleSendMessage } = useMessageHandling(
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
    setIsFirstInteraction, // This will be called when a message is sent successfully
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

  const handleInitiateChat = () => {
    if (isPublic && !submitted && !agentChatUser) {
      console.log("Opening contact dialog");
      setShowContactDialog(true);
    }
  };

  const handleSubmitContactInfo = () => {
    console.log("Contact info submitted:", { name: visitorName, email: visitorEmail });
    setSubmitted(true);
    // Only after submission do we set the user data to be used by hooks
    setUserIdentificationData({
      name: visitorName || undefined,
      email: visitorEmail || undefined
    });
    setShowContactDialog(false);
  };

  const handleInlineFormSubmit = (name: string, email: string) => {
    console.log("Inline form submitted:", { name, email });
    setVisitorName(name);
    setVisitorEmail(email);
    setSubmitted(true);
    setUserIdentificationData({
      name: name || undefined,
      email: email || undefined
    });
  };

  const skipContactInfo = () => {
    console.log("Contact info skipped");
    setSubmitted(true);
    setUserIdentificationData({
      name: "Anonymous User",
      email: undefined
    });
    setShowContactDialog(false);
  };

  // Debug to help diagnose issues
  useEffect(() => {
    console.log("AgentPreviewTab state:", {
      isFirstInteraction,
      submitted,
      agentChatUser,
      userIdentificationData
    });
  }, [isFirstInteraction, submitted, agentChatUser, userIdentificationData]);

  // Calculate if we should show the form - critically important to get this logic right
  // We need to show the form when:
  // 1. It's a public chat AND
  // 2. It's the first interaction (no messages exchanged yet) AND
  // 3. User hasn't submitted their info
  const shouldShowUserInfoForm = isPublic && isFirstInteraction && !submitted && !agentChatUser;

  // Force the form to show when the component first mounts for public chats
  useEffect(() => {
    if (isPublic && !submitted && !agentChatUser) {
      console.log("Setting initial shouldShowUserInfoForm = true");
    }
  }, [isPublic, submitted, agentChatUser]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {!hideHeader && (
        <ChatHeader 
          agent={agent} 
          brandColor={brandColor}
          isPublic={isPublic}
          organization={organization}
        />
      )}

      <div className="flex-1 overflow-y-auto">
        <ChatMessages 
          chatMessages={chatMessages} 
          isLoading={isLoading} 
          agent={agent}
          organization={organization}
          brandColor={brandColor}
          textColor={textColor}
          isPublic={isPublic}
          isMobile={isMobile}
          isFirstInteraction={shouldShowUserInfoForm}
          onUserDataSubmit={handleInlineFormSubmit}
        />
      </div>

      <div className="p-4 border-t flex items-center gap-2">
        <ChatInput
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          onFocus={handleInitiateChat}
          brandColor={brandColor}
          isPublic={isPublic}
          isMobile={isMobile}
          onReset={handleResetConversation}
          canReset={canResetConversation}
          isDisabled={shouldShowUserInfoForm}
        />
      </div>

      {chatMessages.length > 1 && !isPublic && (
        <ResetButton
          onReset={handleResetConversation}
          isLoading={isLoading}
          canReset={canResetConversation}
          brandColor={brandColor}
        />
      )}

      <Dialog open={showContactDialog} onOpenChange={setShowContactDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Before we start chatting...</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Your name (optional)</Label>
              <Input
                id="name"
                placeholder="Enter your name"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Your email (optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={visitorEmail}
                onChange={(e) => setVisitorEmail(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={skipContactInfo} className="sm:order-1">
              Skip
            </Button>
            <Button onClick={handleSubmitContactInfo} className="sm:order-2">
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentPreviewTab;
