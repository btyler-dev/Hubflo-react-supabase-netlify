
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, User, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

type AgentChatHistoryTabProps = {
  agent: any;
};

type ChatSession = {
  id: string;
  created_at: string;
  user_id: string;
  message_count: number;
  last_message: string;
  // Additional fields as needed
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
        // For now, we'll just show some simulated data if the agent is the one being viewed
        
        // Simulated data
        if (agent && agent.id) {
          // In a production system, you'd fetch real data like:
          // const { data, error } = await supabase
          //   .from('chat_sessions')
          //   .select('*')
          //   .eq('agent_id', agent.id)
          //   .order('created_at', { ascending: false });
          
          // For now, we'll just create some simulated data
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
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
            </div>
          ) : chatSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-muted rounded-full p-4 mb-4">
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No chat history yet</h3>
              <p className="text-muted-foreground max-w-md">
                Once your agent starts receiving messages, conversation history will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {chatSessions.map((session) => (
                <div key={session.id} className="border rounded-lg p-4 hover:bg-accent/50 transition-colors cursor-pointer">
                  <div className="flex justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Anonymous User</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{format(new Date(session.created_at), 'MMM d, yyyy')}</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{format(new Date(session.created_at), 'h:mm a')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-sm truncate max-w-md">{session.last_message}</p>
                    <div className="px-2 py-0.5 bg-muted rounded-full text-xs">
                      {session.message_count} messages
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentChatHistoryTab;
