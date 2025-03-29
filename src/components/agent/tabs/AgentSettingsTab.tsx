
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";
import AgentAvatarUpload from "./settings/AgentAvatarUpload";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import SettingsCard from "./settings/SettingsCard";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(agent.avatar_url || null);
  const [instructions, setInstructions] = useState(agent.instructions || "");
  const [restrictions, setRestrictions] = useState(agent.restrictions || "");
  const [isSavingInstructions, setIsSavingInstructions] = useState(false);
  const [isSavingRestrictions, setIsSavingRestrictions] = useState(false);
  
  const handleSaveInstructions = async () => {
    setIsSavingInstructions(true);
    await updateAgent({ instructions });
    setIsSavingInstructions(false);
  };
  
  const handleSaveRestrictions = async () => {
    setIsSavingRestrictions(true);
    await updateAgent({ restrictions });
    setIsSavingRestrictions(false);
  };
  
  return (
    <div className="space-y-6 max-w-3xl">
      <SettingsCard 
        title="Agent Settings" 
        description="Configure your agent's appearance and behavior"
      >
        <div className="space-y-6">
          <AgentAvatarUpload 
            agent={agent} 
            avatarUrl={avatarUrl} 
            setAvatarUrl={setAvatarUrl} 
            updateAgent={updateAgent} 
          />
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Basic Information</h3>
            <AgentBasicSettingsForm 
              agent={agent} 
              updateAgent={updateAgent} 
              hideTitle={true}
            />
          </div>
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Instructions</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Provide custom instructions for how your agent should respond to users.
            </p>
            <Textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Enter custom instructions for your agent..."
              className="min-h-[150px]"
            />
            <div className="mt-4 flex justify-end">
              <Button onClick={handleSaveInstructions} disabled={isSavingInstructions}>
                {isSavingInstructions && (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
                )}
                <Save className="h-4 w-4 mr-2" />
                Save Instructions
              </Button>
            </div>
          </div>
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Restrictions</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Specify topics or responses that your agent should avoid.
            </p>
            <Textarea
              value={restrictions}
              onChange={(e) => setRestrictions(e.target.value)}
              placeholder="Enter topics or responses your agent should avoid..."
              className="min-h-[150px]"
            />
            <div className="mt-4 flex justify-end">
              <Button onClick={handleSaveRestrictions} disabled={isSavingRestrictions}>
                {isSavingRestrictions && (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
                )}
                <Save className="h-4 w-4 mr-2" />
                Save Restrictions
              </Button>
            </div>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
};

export default AgentSettingsTab;
