
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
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
  const [toneOfVoice, setToneOfVoice] = useState(agent.tone_of_voice || "");
  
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

  const { isSaving: isSavingToneOfVoice, setDirty: setToneOfVoiceDirty } = useAutoSave({
    onSave: async () => {
      return await updateAgent({ tone_of_voice: toneOfVoice });
    },
    successMessage: "Tone of voice saved automatically",
    errorMessage: "Failed to auto-save tone of voice",
  });
  
  const handleInstructionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInstructions(e.target.value);
    setInstructionsDirty();
  };
  
  const handleRestrictionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRestrictions(e.target.value);
    setRestrictionsDirty();
  };

  const handleToneOfVoiceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setToneOfVoice(e.target.value);
    setToneOfVoiceDirty();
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
            <AgentBasicSettingsForm 
              agent={agent} 
              updateAgent={updateAgent} 
              hideTitle={true}
              enableAutoSave={true}
            />
          </div>
          
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Instructions</h3>
            <Textarea
              value={instructions}
              onChange={handleInstructionsChange}
              placeholder="Enter custom instructions for your agent..."
              className="min-h-[150px]"
            />
            {isSavingInstructions && (
              <div className="mt-2 flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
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
            {isSavingRestrictions && (
              <div className="mt-2 flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-2">Tone of Voice</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Specify the communication style your agent should use.
            </p>
            <Input
              value={toneOfVoice}
              onChange={handleToneOfVoiceChange}
              placeholder="e.g., Professional, Friendly, Casual"
            />
            {isSavingToneOfVoice && (
              <div className="mt-2 flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AgentSettingsTab;
