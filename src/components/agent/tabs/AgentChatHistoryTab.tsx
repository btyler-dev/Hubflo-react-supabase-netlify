
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, User, Calendar, Clock } from "lucide-react";

type AgentChatHistoryTabProps = {
  agent: any;
};

const AgentChatHistoryTab = ({ agent }: AgentChatHistoryTabProps) => {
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
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="bg-muted rounded-full p-4 mb-4">
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No chat history yet</h3>
            <p className="text-muted-foreground max-w-md">
              Once your agent starts receiving messages, conversation history will appear here.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentChatHistoryTab;
