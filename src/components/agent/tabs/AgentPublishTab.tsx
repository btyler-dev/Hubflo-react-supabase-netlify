
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AgentActivationCard from "./publish/AgentActivationCard";
import AgentShareLinkTab from "./publish/AgentShareLinkTab";
import AgentChatBubbleTab from "./publish/AgentChatBubbleTab";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import ChatBubble from "@/components/agent/ChatBubble";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link, Share } from "lucide-react";

type AgentPublishTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentPublishTab = ({
  agent,
  updateAgent
}: AgentPublishTabProps) => {
  const [isActive] = useState(agent.is_active || false);
  const {
    organization
  } = useAuth();
  
  return (
    <ScrollArea className="h-full w-full pr-4">
      <div className="space-y-8 max-w-full mx-auto pb-8">
        {isActive && (
          <>
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Link className="h-5 w-5 mr-2 text-[#060520]" />
                  <CardTitle>Share Link</CardTitle>
                </div>
                <CardDescription>
                  Share a direct link to your agent with your users. They can access it from any browser.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AgentShareLinkTab agentPublicId={agent.public_id} />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Share className="h-5 w-5 mr-2 text-[#060520]" />
                  <CardTitle>Chat Bubble</CardTitle>
                </div>
                <CardDescription>
                  Add a floating chat bubble to your website. Your users can click on it to interact with your agent.
                </CardDescription>
              </CardHeader>
              <CardContent>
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
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </ScrollArea>
  );
};

export default AgentPublishTab;
