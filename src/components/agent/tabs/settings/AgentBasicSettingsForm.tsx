
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAutoSave } from "@/hooks/useAutoSave";

const basicSettingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  agent_name: z.string().optional(),
  welcome_message: z.string().optional(),
  conversation_starters: z.string().optional(),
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
  const basicForm = useForm<BasicSettingsFormValues>({
    resolver: zodResolver(basicSettingsSchema),
    defaultValues: {
      title: agent.title || "",
      description: agent.description || "",
      agent_name: agent.agent_name || "",
      welcome_message: agent.welcome_message || "",
      conversation_starters: agent.conversation_starters ? agent.conversation_starters.join("\n") : "",
      notification_email: agent.notification_email || "",
    },
  });
  
  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      if (!enableAutoSave) return;
      const data = basicForm.getValues();
      
      // Convert the conversation starters from a string to an array
      const formattedData = {
        ...data,
        conversation_starters: data.conversation_starters ? 
          data.conversation_starters.split("\n").filter(s => s.trim() !== "") : 
          []
      };
      
      return await updateAgent(formattedData);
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

  return (
    <Form {...basicForm}>
      <form className="space-y-4">
        {!hideTitle && (
          <FormField
            control={basicForm.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-medium text-gray-700">Agent Title</FormLabel>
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
              <FormLabel className="text-base font-medium text-gray-700">Agent Name</FormLabel>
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
              <FormLabel className="text-base font-medium text-gray-700">Description</FormLabel>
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
              <FormLabel className="text-base font-medium text-gray-700">Welcome Message</FormLabel>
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
          name="conversation_starters"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-medium text-gray-700">Conversation Starters</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter conversation starters, one per line. These will be displayed as buttons when the conversation begins."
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
              <FormLabel className="text-base font-medium text-gray-700">Notification Email</FormLabel>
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
        
        {enableAutoSave && isSaving && (
          <div className="flex justify-end">
            <span className="text-sm text-muted-foreground">
              Auto-saving...
            </span>
          </div>
        )}
      </form>
    </Form>
  );
};

export default AgentBasicSettingsForm;
