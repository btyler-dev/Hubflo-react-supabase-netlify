
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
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
  const [greeting, setGreeting] = useState(agent.greeting || "");
  const [thankYouMessage, setThankYouMessage] = useState(agent.thank_you_message || "");
  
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
  
  const { isSaving: isSavingGreeting, setDirty: setGreetingDirty } = useAutoSave({
    onSave: async () => {
      return await updateAgent({ greeting });
    },
    successMessage: "Greeting saved automatically",
    errorMessage: "Failed to auto-save greeting",
  });
  
  const { isSaving: isSavingThankYou, setDirty: setThankYouDirty } = useAutoSave({
    onSave: async () => {
      return await updateAgent({ thank_you_message: thankYouMessage });
    },
    successMessage: "Thank you message saved automatically",
    errorMessage: "Failed to auto-save thank you message",
  });
  
  const handleInstructionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInstructions(e.target.value);
    setInstructionsDirty();
  };
  
  const handleRestrictionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRestrictions(e.target.value);
    setRestrictionsDirty();
  };
  
  const handleGreetingChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setGreeting(e.target.value);
    setGreetingDirty();
  };
  
  const handleThankYouChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setThankYouMessage(e.target.value);
    setThankYouDirty();
  };
  
  return (
    <div className="h-full w-full overflow-auto pr-4">
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="space-y-6 w-full">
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
              <h3 className="text-lg font-medium mb-2">Greeting</h3>
              <p className="text-sm text-muted-foreground mb-4">
                This is the first message your agent will send when a conversation starts.
              </p>
              <Textarea
                value={greeting}
                onChange={handleGreetingChange}
                placeholder="Enter a greeting message for your agent..."
                className="min-h-[100px] bg-white text-foreground"
              />
              {isSavingGreeting && (
                <div className="mt-2 flex justify-end">
                  <span className="text-sm text-muted-foreground">
                    Auto-saving...
                  </span>
                </div>
              )}
            </div>
            
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium mb-2">Thank You Message</h3>
              <p className="text-sm text-muted-foreground mb-4">
                This message will be displayed when a conversation is completed. Leave empty to use the default message.
              </p>
              <Textarea
                value={thankYouMessage}
                onChange={handleThankYouChange}
                placeholder="Thank you for the conversation. If you have further questions, feel free to start a new chat."
                className="min-h-[100px] bg-white text-foreground"
              />
              {isSavingThankYou && (
                <div className="mt-2 flex justify-end">
                  <span className="text-sm text-muted-foreground">
                    Auto-saving...
                  </span>
                </div>
              )}
            </div>
            
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium mb-2">Instructions</h3>
              <Textarea
                value={instructions}
                onChange={handleInstructionsChange}
                placeholder="Enter custom instructions for your agent..."
                className="min-h-[150px] bg-white text-foreground"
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
                className="min-h-[150px] bg-white text-foreground"
              />
              {isSavingRestrictions && (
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
    </div>
  );
};

export default AgentSettingsTab;
