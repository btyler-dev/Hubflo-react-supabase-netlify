
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AgentActivationCard from "./publish/AgentActivationCard";
import AgentShareLinkTab from "./publish/AgentShareLinkTab";
import AgentChatBubbleTab from "./publish/AgentChatBubbleTab";
import AgentUsageStatsCard from "./publish/AgentUsageStatsCard";

type AgentPublishTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentPublishTab = ({ agent, updateAgent }: AgentPublishTabProps) => {
  const [isActive, setIsActive] = useState(agent.is_active || false);
  const [chatEmbedType, setChatEmbedType] = useState<"link" | "bubble">("link");
  
  return (
    <div className="space-y-6">
      <AgentActivationCard agent={agent} updateAgent={updateAgent} />
      
      {isActive && (
        <div>
          <Tabs defaultValue="link" onValueChange={(value) => setChatEmbedType(value as "link" | "bubble")}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="link">Share Link</TabsTrigger>
              <TabsTrigger value="bubble">Chat Bubble</TabsTrigger>
            </TabsList>
            
            <TabsContent value="link">
              <AgentShareLinkTab agentPublicId={agent.public_id} />
            </TabsContent>
            
            <TabsContent value="bubble">
              <AgentChatBubbleTab agent={agent} updateAgent={updateAgent} />
            </TabsContent>
          </Tabs>
        </div>
      )}
      
      <AgentUsageStatsCard />
    </div>
  );
};

export default AgentPublishTab;
