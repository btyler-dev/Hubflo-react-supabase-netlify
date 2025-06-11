import { useState } from "react";
import AgentActivationCard from "./publish/AgentActivationCard";
import AgentShareLinkTab from "./publish/AgentShareLinkTab";
import AgentChatBubbleTab from "./publish/AgentChatBubbleTab";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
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
    <div className="w-full space-y-8 pb-12">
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
              <AgentShareLinkTab
                agentPublicId={agent.public_id}
                agentUrl={organization?.agent_url || ''}
              />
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
              <AgentChatBubbleTab agent={agent} updateAgent={updateAgent} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default AgentPublishTab;
