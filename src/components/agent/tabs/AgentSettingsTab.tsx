import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import GeneralInstructionsForm from "./settings/GeneralInstructionsForm";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LightbulbIcon, MessageSquareIcon, BellIcon } from "lucide-react";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

// Create schema for the webhook URL field
const endChatSchema = z.object({
  thank_you_message: z.string().optional(),
});

type EndChatFormValues = z.infer<typeof endChatSchema>;

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const endChatForm = useForm<EndChatFormValues>({
    resolver: zodResolver(endChatSchema),
    defaultValues: {
      thank_you_message: agent.thank_you_message || "",
    },
  });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const data = endChatForm.getValues();
      
      // Check if there are actual changes before updating
      const hasChanges = Object.entries(data).some(([key, value]) => 
        agent[key] !== value
      );
      
      if (!hasChanges) {
        return; // Skip update if no changes detected
      }
      
      return await updateAgent(data);
    },
    successMessage: "End of chat settings saved automatically",
    errorMessage: "Failed to auto-save end of chat settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = endChatForm.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [endChatForm, setDirty]);

  const renderSectionHeading = (icon: React.ReactNode, title: string) => (
    <div className="flex items-center gap-2 mb-4">
      <div className="p-2 bg-amber-100 rounded-md text-amber-500">
        {icon}
      </div>
      <h3 className="text-lg font-medium">{title}</h3>
    </div>
  );

  return (
    <div className="w-full space-y-6">
      {/* Behavior Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<LightbulbIcon className="h-5 w-5" />, "Behavior")}
            
            {/* Agent Type Selector */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium text-gray-700">Agent Type</h4>
              <div className="grid grid-cols-2 gap-4">
                <div 
                  className={`border rounded-lg p-4 flex items-start gap-3 cursor-pointer transition-all
                    ${agent.agent_type === 'calculator' ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-400'}`}
                  onClick={() => agent.agent_type !== 'calculator' && updateAgent({ agent_type: 'calculator' })}
                >
                  <div className="p-2 rounded-full bg-blue-100 text-blue-600">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="18" x="3" y="3" rx="2" />
                      <path d="M9 13h6" />
                      <path d="M9 17h6" />
                      <path d="M9 9h6" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-medium">Calculator Agent</h4>
                    <p className="text-sm text-gray-600 mt-1">Generate single-output responses based on user input.</p>
                  </div>
                  {agent.agent_type === 'calculator' && (
                    <div className="ml-auto">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </div>
                  )}
                </div>
                
                <div 
                  className={`border rounded-lg p-4 flex items-start gap-3 cursor-pointer transition-all
                    ${(!agent.agent_type || agent.agent_type === 'chat') ? 'border-blue-500 bg-blue-50' : 'hover:border-gray-400'}`}
                  onClick={() => agent.agent_type !== 'chat' && updateAgent({ agent_type: 'chat' })}
                >
                  <div className="p-2 rounded-full bg-indigo-100 text-indigo-600">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-medium">Conversational Agent</h4>
                    <p className="text-sm text-gray-600 mt-1">Interactive chat-based agent with multiple turns.</p>
                  </div>
                  {(!agent.agent_type || agent.agent_type === 'chat') && (
                    <div className="ml-auto">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <GeneralInstructionsForm 
              agent={agent}
              updateAgent={updateAgent}
            />
            
            <AgentBasicSettingsForm
              agent={agent}
              updateAgent={updateAgent}
              hideTitle={true}
              enableAutoSave={true}
              showOnly={[]}
            />
          </div>
        </CardContent>
      </Card>

      {/* Conversation Starters Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<MessageSquareIcon className="h-5 w-5" />, "Conversation Starters")}
            
            <AgentBasicSettingsForm
              agent={agent}
              updateAgent={updateAgent}
              hideTitle={true}
              enableAutoSave={true}
              showOnly={["welcome_message", "conversation_starters"]}
            />
          </div>
        </CardContent>
      </Card>

      {/* End of Chat Behavior Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<BellIcon className="h-5 w-5" />, "End of Chat Behavior")}
            
            <Form {...endChatForm}>
              <form className="space-y-4">
                <FormField
                  control={endChatForm.control}
                  name="thank_you_message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">Thank You Message</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter a thank you message to display when the conversation ends"
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <AgentBasicSettingsForm
                  agent={agent}
                  updateAgent={updateAgent}
                  hideTitle={true}
                  enableAutoSave={true}
                  showOnly={["notification_email", "notification_webhook_url"]}
                />
              </form>
            </Form>
            
            {isSaving && (
              <div className="flex justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSettingsTab;
