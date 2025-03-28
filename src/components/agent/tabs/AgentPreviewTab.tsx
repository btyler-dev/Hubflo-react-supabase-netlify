
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Play, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type AgentPreviewTabProps = {
  agent: any;
};

const AgentPreviewTab = ({ agent }: AgentPreviewTabProps) => {
  const [message, setMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{type: 'user' | 'agent', content: string}>>([]);
  const { organization } = useAuth();
  
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    // Add user message to chat
    setChatMessages(prev => [...prev, {type: 'user', content: message}]);
    
    // In a real implementation, this would send the message to a backend
    // For now, just simulate a response after a delay
    setTimeout(() => {
      setChatMessages(prev => [...prev, {type: 'agent', content: `This is a simulated response. In the future, the agent will reply with real answers.`}]);
    }, 1000);
    
    setMessage("");
  };

  // Get initial letter for avatar fallback
  const getInitials = (name: string) => {
    return name.charAt(0).toUpperCase();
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
            <div className="flex items-center space-x-4 mb-4">
              <Avatar className="h-14 w-14">
                {agent.avatar_url ? (
                  <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                ) : (
                  <AvatarFallback>
                    {getInitials(agent.agent_name || agent.title)}
                  </AvatarFallback>
                )}
              </Avatar>
              <div>
                <div className="font-semibold text-xl">{agent.agent_name || agent.title}</div>
                <div className="text-muted-foreground">{agent.description || "No description provided."}</div>
              </div>
            </div>
            
            <div className="border rounded-lg p-4 mb-4 bg-muted/20 min-h-[300px] flex flex-col">
              <div className="flex-1 overflow-y-auto space-y-4">
                {chatMessages.length === 0 && agent.welcome_message ? (
                  <div className="flex gap-2 items-start">
                    <Avatar className="h-8 w-8 mt-1">
                      {agent.avatar_url ? (
                        <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                      ) : (
                        <AvatarFallback>
                          {getInitials(agent.agent_name || agent.title)}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="bg-primary/10 p-2 rounded-lg max-w-[80%]">
                      {agent.welcome_message}
                    </div>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="text-center text-muted-foreground pt-20">
                    Start a conversation to see how your agent responds.
                  </div>
                ) : (
                  chatMessages.map((msg, index) => (
                    <div key={index} className={`flex gap-2 items-start ${msg.type === 'user' ? 'justify-end' : ''}`}>
                      {msg.type === 'agent' && (
                        <Avatar className="h-8 w-8 mt-1">
                          {agent.avatar_url ? (
                            <AvatarImage src={agent.avatar_url} alt={agent.agent_name || agent.title} />
                          ) : (
                            <AvatarFallback>
                              {getInitials(agent.agent_name || agent.title)}
                            </AvatarFallback>
                          )}
                        </Avatar>
                      )}
                      <div className={`p-2 rounded-lg max-w-[80%] ${
                        msg.type === 'user' 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-primary/10'
                      }`}>
                        {msg.content}
                      </div>
                      {msg.type === 'user' && (
                        <Avatar className="h-8 w-8 mt-1">
                          <AvatarFallback>U</AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  ))
                )}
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
                  {organization.website && <p>Website: {organization.website}</p>}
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
