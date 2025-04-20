import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import ChatSessionItem from "@/components/agent/chat/ChatSessionItem";
import { useAgentConversations } from "@/hooks/chat/useAgentConversations";
import ConversationDetailModal from "@/components/agent/chat/ConversationDetailModal";

type AgentChatHistoryTabProps = {
  agent: any;
};

const AgentChatHistoryTab = ({ agent }: AgentChatHistoryTabProps) => {
  const { conversations, isLoading, error } = useAgentConversations(agent?.id);
  const { toast } = useToast();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  // Show error toast if needed
  if (error) {
    toast({
      variant: "destructive",
      title: "Failed to load chat history",
      description: error || "An unexpected error occurred"
    });
  }

  const handleSessionClick = (sessionId: string) => {
    setSelectedConversationId(sessionId);
  };

  const handleCloseModal = () => {
    setSelectedConversationId(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Chat History</CardTitle>
          <CardDescription>
            View past conversations with your agent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No chat history yet"
              description="Once your agent starts receiving messages, conversation history will appear here."
            />
          ) : (
            <div className="space-y-4">
              {conversations.map((conversation) => (
                <ChatSessionItem
                  key={conversation.id}
                  session={{
                    id: conversation.id,
                    created_at: conversation.created_at,
                    user_id: conversation.user_id || "anonymous",
                    message_count: conversation.message_count || 0,
                    last_message: conversation.summary || "Conversation",
                    form_fields: conversation.form_fields
                  }}
                  onClick={() => handleSessionClick(conversation.id)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Conversation Detail Modal */}
      <ConversationDetailModal
        conversationId={selectedConversationId}
        onClose={handleCloseModal}
        agentName={agent?.name || "Agent"}
      />
    </div>
  );
};

export default AgentChatHistoryTab;
