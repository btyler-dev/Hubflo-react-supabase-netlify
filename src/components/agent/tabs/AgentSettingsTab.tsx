import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import AgentBasicSettingsForm from "./settings/AgentBasicSettingsForm";
import GeneralInstructionsForm from "./settings/GeneralInstructionsForm";
import SplashPageCustomizationForm from "./settings/SplashPageCustomizationForm";
import { Card, CardContent } from "@/components/ui/card";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LightbulbIcon, MessageSquareIcon, BellIcon, Target, Users, MessageCircle, Search, HelpCircle, UserIcon, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type AgentSettingsTabProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

// Create schema for the webhook URL field
const endChatSchema = z.object({
  thank_you_message: z.string().optional(),
});

// Create schema for creativity level
const creativitySchema = z.object({
  ai_temperature: z.number().min(0).max(2).default(0.15),
});

type EndChatFormValues = z.infer<typeof endChatSchema>;
type CreativityFormValues = z.infer<typeof creativitySchema>;

const AgentSettingsTab = ({ agent, updateAgent }: AgentSettingsTabProps) => {
  const endChatForm = useForm<EndChatFormValues>({
    resolver: zodResolver(endChatSchema),
    defaultValues: {
      thank_you_message: agent.thank_you_message || "",
    },
  });

  const creativityForm = useForm<CreativityFormValues>({
    resolver: zodResolver(creativitySchema),
    defaultValues: {
      ai_temperature: agent.ai_temperature ?? 0.15,
    },
  });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const endChatData = endChatForm.getValues();
      const creativityData = creativityForm.getValues();
      const data = { ...endChatData, ...creativityData };
      
      // Check if there are actual changes before updating
      const hasChanges = Object.entries(data).some(([key, value]) => 
        agent[key] !== value
      );
      
      if (!hasChanges) {
        return; // Skip update if no changes detected
      }
      
      return await updateAgent(data);
    },
    successMessage: "Settings saved automatically",
    errorMessage: "Failed to auto-save settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const endChatSubscription = endChatForm.watch(() => {
      setDirty();
    });
    
    const creativitySubscription = creativityForm.watch(() => {
      setDirty();
    });
    
    return () => {
      endChatSubscription.unsubscribe();
      creativitySubscription.unsubscribe();
    };
  }, [endChatForm, creativityForm, setDirty]);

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

      {/* Creativity Level Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<Zap className="h-5 w-5" />, "Creativity Level")}
            
            <Form {...creativityForm}>
              <form className="space-y-4">
                <FormField
                  control={creativityForm.control}
                  name="ai_temperature"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Response Creativity
                      </FormLabel>
                      <FormControl>
                        <div className="space-y-4">
                          <Slider
                            min={0}
                            max={2}
                            step={0.05}
                            value={[field.value]}
                            onValueChange={(value) => field.onChange(value[0])}
                            className="w-full"
                          />
                          <div className="flex justify-between text-xs text-gray-500">
                            <span>Precise & Consistent</span>
                            <span className="font-medium">{field.value.toFixed(2)}</span>
                            <span>Creative & Spontaneous</span>
                          </div>
                        </div>
                      </FormControl>
                      <p className="text-xs text-gray-500 mt-2">
                        Lower values make responses more predictable and focused. Higher values encourage more creative and varied responses.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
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
              </form>
            </Form>
            
            <AgentBasicSettingsForm
              agent={agent}
              updateAgent={updateAgent}
              hideTitle={true}
              enableAutoSave={true}
              showOnly={["notification_email", "notification_webhook_url"]}
            />
            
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

      {/* Splash Page Customization Section */}
      <Card className="border rounded-lg">
        <CardContent className="p-6">
          <div className="space-y-6">
            {renderSectionHeading(<UserIcon className="h-5 w-5" />, "Splash Page Text")}
            
            <SplashPageCustomizationForm
              agent={agent}
              updateAgent={updateAgent}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSettingsTab;
