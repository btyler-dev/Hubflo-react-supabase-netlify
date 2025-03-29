import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import ChatSessionItem, { ChatSession } from "@/components/agent/chat/ChatSessionItem";

type AgentChatHistoryTabProps = {
  agent: any;
};

const AgentChatHistoryTab = ({ agent }: AgentChatHistoryTabProps) => {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchChatHistory = async () => {
      try {
        setIsLoading(true);
        
        // This is a placeholder. In a real implementation, you would fetch from a 'chat_sessions' table
        // Simulated data
        if (agent && agent.id) {
          const simulatedData: ChatSession[] = [];
          
          // If this isn't the first time viewing this agent, show some sample data
          if (localStorage.getItem(`agent_${agent.id}_viewed`)) {
            for (let i = 0; i < 3; i++) {
              const date = new Date();
              date.setDate(date.getDate() - i);
              
              simulatedData.push({
                id: `sim-${i}`,
                created_at: date.toISOString(),
                user_id: "anonymous",
                message_count: Math.floor(Math.random() * 10) + 3,
                last_message: ["How can I help you?", "Thank you for your question.", "Is there anything else you need?"][i % 3]
              });
            }
          }
          
          // Mark this agent as viewed
          localStorage.setItem(`agent_${agent.id}_viewed`, 'true');
          
          setChatSessions(simulatedData);
        }
      } catch (error: any) {
        console.error("Error fetching chat history:", error);
        toast({
          variant: "destructive",
          title: "Failed to load chat history",
          description: error.message || "An unexpected error occurred"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchChatHistory();
  }, [agent]);

  const handleSessionClick = (sessionId: string) => {
    console.log(`Clicked on session ${sessionId}`);
    // Future implementation: navigate to chat detail view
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
          ) : chatSessions.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No chat history yet"
              description="Once your agent starts receiving messages, conversation history will appear here."
            />
          ) : (
            <div className="space-y-4">
              {chatSessions.map((session) => (
                <ChatSessionItem 
                  key={session.id}
                  session={session}
                  onClick={() => handleSessionClick(session.id)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentChatHistoryTab;
