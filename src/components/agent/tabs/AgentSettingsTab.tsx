
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Save } from "lucide-react";
import AgentAvatarUpload from "./settings/AgentAvatarUpload";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(agent.avatar_url || null);
  const [instructions, setInstructions] = useState(agent.instructions || "");
  const [restrictions, setRestrictions] = useState(agent.restrictions || "");
  
  const { isSaving: isSavingInstructions, setDirty: setInstructionsDirty } = useAutoSave({
    onSave: async () => {
      return await updateAgent({ instructions });
    },
    successMessage: "Instructions saved automatically",
    errorMessage: "Failed to auto-save instructions",
  });
  
  const { isSaving: isSavingRestrictions, setDirty: setRestrictionsDirty } = useAutoSave({
    onSave: async () => {
      return await updateAgent({ restrictions });
    },
    successMessage: "Restrictions saved automatically",
    errorMessage: "Failed to auto-save restrictions",
  });
  
  const handleInstructionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInstructions(e.target.value);
    setInstructionsDirty();
  };
  
  const handleRestrictionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRestrictions(e.target.value);
    setRestrictionsDirty();
  };
  
  const handleSaveInstructions = async () => {
    await updateAgent({ instructions });
  };
  
  const handleSaveRestrictions = async () => {
    await updateAgent({ restrictions });
  };
  
  return (
    <Card className="max-w-3xl">
      <CardContent className="pt-6">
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
              enableAutoSave={true}
            />
          </div>
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Instructions</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Provide custom instructions for how your agent should respond to users.
            </p>
            <Textarea
              value={instructions}
              onChange={handleInstructionsChange}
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
              {isSavingInstructions && (
                <span className="ml-2 flex items-center text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              )}
            </div>
          </div>
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Restrictions</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Specify topics or responses that your agent should avoid.
            </p>
            <Textarea
              value={restrictions}
              onChange={handleRestrictionsChange}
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
              {isSavingRestrictions && (
                <span className="ml-2 flex items-center text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AgentSettingsTab;
