
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AgentActivationCard from "./publish/AgentActivationCard";
import AgentShareLinkTab from "./publish/AgentShareLinkTab";
import AgentChatBubbleTab from "./publish/AgentChatBubbleTab";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import ChatBubble from "@/components/agent/ChatBubble";
import { ScrollArea } from "@/components/ui/scroll-area";

type AgentPublishTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentPublishTab = ({ agent, updateAgent }: AgentPublishTabProps) => {
  const [isActive] = useState(agent.is_active || false);
  const [chatEmbedType, setChatEmbedType] = useState<"link" | "bubble">("link");
  const { organization } = useAuth();
  
  return (
    <ScrollArea className="w-full h-full pr-4">
      <div className="space-y-8 max-w-full mx-auto pb-8">
        <Card>
          <CardHeader>
            <CardTitle>Activation Status</CardTitle>
            <CardDescription>
              Enable or disable your agent. Only active agents can be shared or embedded.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AgentActivationCard agent={agent} updateAgent={updateAgent} />
          </CardContent>
        </Card>
        
        {isActive && (
          <Card>
            <CardHeader>
              <CardTitle>Share Your Agent</CardTitle>
              <CardDescription>
                Choose how to share your agent with your users. You can either provide a direct link or embed a chat bubble on your website.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="link" onValueChange={(value) => setChatEmbedType(value as "link" | "bubble")}>
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="link">Share Link</TabsTrigger>
                  <TabsTrigger value="bubble">Chat Bubble</TabsTrigger>
                </TabsList>
                
                <TabsContent value="link">
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Share a direct link to your agent with your users. They can access it from any browser without any installation.
                    </p>
                    <AgentShareLinkTab agentPublicId={agent.public_id} />
                  </div>
                </TabsContent>
                
                <TabsContent value="bubble">
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Add a floating chat bubble to your website. Your users can click on it to interact with your agent without leaving your site.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <AgentChatBubbleTab agent={agent} updateAgent={updateAgent} />
                      </div>
                      <div className="bg-slate-100 rounded-lg p-6 h-80 relative">
                        <div className="absolute bottom-0 right-0 scale-75 origin-bottom-right">
                          <ChatBubble 
                            agentId={agent.public_id}
                            greeting={agent.greeting || "Hi! How can I assist you?"}
                            avatarUrl={agent.avatar_url}
                            agentName={agent.title}
                            organization={organization}
                            brandColor={organization?.brand_color || "#060520"}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </ScrollArea>
  );
};

export default AgentPublishTab;
