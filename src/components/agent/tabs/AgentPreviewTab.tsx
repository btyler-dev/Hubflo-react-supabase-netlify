
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Play, Send } from "lucide-react";

type AgentPreviewTabProps = {
  agent: any;
};

const AgentPreviewTab = ({ agent }: AgentPreviewTabProps) => {
  const [message, setMessage] = useState("");
  const { organization } = useAuth();
  
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    // In a real implementation, this would send the message to a backend
    // For now, just clear the input
    setMessage("");
  };

  return (
    <div className="grid md:grid-cols-2 gap-8">
      <div>
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Agent Preview</CardTitle>
            <CardDescription>
              This is how your agent will appear to end users.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col space-y-3 mb-4">
              <div className="font-semibold text-xl">{agent.title}</div>
              <div className="text-muted-foreground">{agent.description || "No description provided."}</div>
            </div>
            
            <div className="border rounded-lg p-4 mb-4 bg-muted/20 min-h-[300px] flex flex-col">
              <div className="flex-1 overflow-y-auto">
                {/* Chat messages would appear here */}
                <div className="text-center text-muted-foreground pt-20">
                  Start a conversation to see how your agent responds.
                </div>
              </div>
              
              <form onSubmit={handleSendMessage} className="mt-auto flex gap-2 pt-4">
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1"
                />
                <Button type="submit" size="icon">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" leftIcon={<Play className="h-4 w-4 mr-2" />}>
              Test Agent
            </Button>
          </CardFooter>
        </Card>
      </div>
      
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Public Information</CardTitle>
            <CardDescription>
              These details from your organization will be visible to users who interact with your agent.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-medium mb-1">Services Overview</h3>
              <p className="text-muted-foreground">
                {organization?.services_overview || "No services overview provided."}
              </p>
            </div>
            
            <div>
              <h3 className="font-medium mb-1">Business Details</h3>
              <p className="text-muted-foreground">
                {organization?.business_overview || "No business details provided."}
              </p>
            </div>
            
            {organization?.contact_info && (
              <div>
                <h3 className="font-medium mb-1">Contact Information</h3>
                <div className="text-muted-foreground">
                  {organization.contact_info.email && <p>Email: {organization.contact_info.email}</p>}
                  {organization.contact_info.phone && <p>Phone: {organization.contact_info.phone}</p>}
                  {organization.contact_info.website && <p>Website: {organization.contact_info.website}</p>}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AgentPreviewTab;
