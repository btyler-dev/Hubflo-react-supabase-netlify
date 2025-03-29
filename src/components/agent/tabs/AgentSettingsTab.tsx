
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import AgentAvatarUpload from "./settings/AgentAvatarUpload";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import GeneralInstructionsForm from "./settings/GeneralInstructionsForm";
import SettingsCard from "./settings/SettingsCard";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(agent.avatar_url || null);
  const { toast } = useToast();
  
  return (
    <div className="space-y-6">
      <SettingsCard 
        title="Basic Settings" 
        description="Update your agent's fundamental details."
      >
        <AgentAvatarUpload 
          agent={agent} 
          avatarUrl={avatarUrl} 
          setAvatarUrl={setAvatarUrl} 
          updateAgent={updateAgent} 
        />
        
        <AgentBasicSettingsForm 
          agent={agent} 
          updateAgent={updateAgent} 
        />
      </SettingsCard>

      <SettingsCard
        title="General Instructions"
        description="Define how your agent should behave and respond to queries."
      >
        <GeneralInstructionsForm
          agent={agent}
          updateAgent={updateAgent}
        />
      </SettingsCard>
    </div>
  );
};

export default AgentSettingsTab;
