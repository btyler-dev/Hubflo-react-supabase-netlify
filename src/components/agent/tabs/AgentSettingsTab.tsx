
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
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
  const [importantInstructions, setImportantInstructions] = useState(agent.important_instructions || "");
  const [isSavingInstructions, setIsSavingInstructions] = useState(false);
  const [isSavingRestrictions, setIsSavingRestrictions] = useState(false);
  const [isSavingImportantInstructions, setIsSavingImportantInstructions] = useState(false);
  const { toast } = useToast();
  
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
  
  const handleSaveImportantInstructions = async () => {
    setIsSavingImportantInstructions(true);
    await updateAgent({ important_instructions: importantInstructions });
    setIsSavingImportantInstructions(false);
  };
  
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
        title="Instructions"
        description="Provide custom instructions for how your agent should respond to users."
      >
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
      </SettingsCard>
      
      <SettingsCard
        title="Restrictions"
        description="Specify topics or responses that your agent should avoid."
      >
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
      </SettingsCard>
      
      <SettingsCard
        title="Important Instructions"
        description="Add critical instructions that your agent must follow."
      >
        <Textarea
          value={importantInstructions}
          onChange={(e) => setImportantInstructions(e.target.value)}
          placeholder="Enter critical instructions your agent must follow..."
          className="min-h-[150px]"
        />
        <div className="mt-4 flex justify-end">
          <Button onClick={handleSaveImportantInstructions} disabled={isSavingImportantInstructions}>
            {isSavingImportantInstructions && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Important Instructions
          </Button>
        </div>
      </SettingsCard>
    </div>
  );
};

export default AgentSettingsTab;
