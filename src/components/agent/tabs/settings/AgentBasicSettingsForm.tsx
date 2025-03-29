
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAutoSave } from "@/hooks/useAutoSave";

const basicSettingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  agent_name: z.string().optional(),
  welcome_message: z.string().optional(),
  notification_email: z.string().email("Please enter a valid email").optional().or(z.literal('')),
});

type BasicSettingsFormValues = z.infer<typeof basicSettingsSchema>;

interface AgentBasicSettingsFormProps {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
  hideTitle?: boolean;
  enableAutoSave?: boolean;
}

const AgentBasicSettingsForm = ({ 
  agent, 
  updateAgent, 
  hideTitle = false,
  enableAutoSave = false
}: AgentBasicSettingsFormProps) => {
  const [isSavingBasic, setIsSavingBasic] = useState(false);
  
  const basicForm = useForm<BasicSettingsFormValues>({
    resolver: zodResolver(basicSettingsSchema),
    defaultValues: {
      title: agent.title || "",
      description: agent.description || "",
      agent_name: agent.agent_name || "",
      welcome_message: agent.welcome_message || "",
      notification_email: agent.notification_email || "",
    },
  });
  
  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      if (!enableAutoSave) return;
      const data = basicForm.getValues();
      setIsSavingBasic(true);
      const result = await updateAgent(data);
      setIsSavingBasic(false);
      return result;
    },
    successMessage: "Basic settings saved automatically",
    errorMessage: "Failed to auto-save basic settings",
  });
  
  // Set up form change subscriptions for auto-save
  useEffect(() => {
    if (!enableAutoSave) return;
    
    const subscription = basicForm.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [basicForm, enableAutoSave, setDirty]);
  
  const handleSaveBasicSettings = async (data: BasicSettingsFormValues) => {
    setIsSavingBasic(true);
    await updateAgent(data);
    setIsSavingBasic(false);
  };

  return (
    <Form {...basicForm}>
      <form onSubmit={basicForm.handleSubmit(handleSaveBasicSettings)} className="space-y-4">
        {!hideTitle && (
          <FormField
            control={basicForm.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Agent Title</FormLabel>
                <FormControl>
                  <Input placeholder="Enter agent title" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        <FormField
          control={basicForm.control}
          name="agent_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Agent Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter a friendly name for your agent" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={basicForm.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe your agent's purpose and capabilities"
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={basicForm.control}
          name="welcome_message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Welcome Message</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter a welcome message that will be shown to users when they first interact with your agent"
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={basicForm.control}
          name="notification_email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notification Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="Email for agent notifications"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex justify-end items-center">
          <Button type="submit" disabled={isSavingBasic || isSaving}>
            {(isSavingBasic || isSaving) && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Settings
          </Button>
          {enableAutoSave && isSaving && (
            <span className="ml-2 text-sm text-muted-foreground">
              Auto-saving...
            </span>
          )}
        </div>
      </form>
    </Form>
  );
};

export default AgentBasicSettingsForm;
