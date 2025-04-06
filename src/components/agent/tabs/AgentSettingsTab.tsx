
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import AgentAvatarUpload from "./settings/AgentAvatarUpload";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import GeneralInstructionsForm from "./settings/GeneralInstructionsForm";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(agent.avatar_url || null);
  const [thankYouMessage, setThankYouMessage] = useState(agent.thank_you_message || "");
  
  const { isSaving: isSavingThankYou, setDirty: setThankYouDirty } = useAutoSave({
    onSave: async () => {
      return await updateAgent({ thank_you_message: thankYouMessage });
    },
    successMessage: "Thank you message saved automatically",
    errorMessage: "Failed to auto-save thank you message",
  });
  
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
              <GeneralInstructionsForm 
                agent={agent} 
                updateAgent={updateAgent} 
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSettingsTab;
