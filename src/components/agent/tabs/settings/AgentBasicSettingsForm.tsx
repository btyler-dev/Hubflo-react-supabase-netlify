import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const basicSettingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  agent_name: z.string().optional(),
  welcome_message: z.string().optional(),
  conversation_starters: z.string().optional(),
  notification_email: z.string().email("Please enter a valid email").optional().or(z.literal('')),
  allow_web_search: z.enum(["disabled", "enabled"]).default("disabled"),
});

type BasicSettingsFormValues = z.infer<typeof basicSettingsSchema>;

interface AgentBasicSettingsFormProps {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
  hideTitle?: boolean;
  enableAutoSave?: boolean;
  showOnly?: string[];
}

const AgentBasicSettingsForm = ({
  agent,
  updateAgent,
  hideTitle = false,
  enableAutoSave = false,
  showOnly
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
      allow_web_search: agent.allow_web_search || "disabled",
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

  // Helper function to determine if a field should be shown
  const shouldShowField = (fieldName: string) => {
    if (!showOnly) return true;
    return showOnly.includes(fieldName);
  };

  return (
    <Form {...basicForm}>
      <form className="space-y-4">
        {!hideTitle && shouldShowField('title') && (
          <FormField
            control={basicForm.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">Agent Title</FormLabel>
                <FormControl>
                  <Input placeholder="Enter agent title" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {shouldShowField('agent_name') && (
          <FormField
            control={basicForm.control}
            name="agent_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">Agent Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter a friendly name for your agent" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {shouldShowField('description') && (
          <FormField
            control={basicForm.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">Description</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Describe your agent's purpose and capabilities"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {shouldShowField('welcome_message') && (
          <FormField
            control={basicForm.control}
            name="welcome_message"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">Welcome Message</FormLabel>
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
        )}

        {shouldShowField('conversation_starters') && (
          <FormField
            control={basicForm.control}
            name="conversation_starters"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">Starter Options</FormLabel>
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
        )}

        {shouldShowField('notification_email') && (
          <FormField
            control={basicForm.control}
            name="notification_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">Notification Email</FormLabel>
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
        )}

        {shouldShowField('allow_web_search') && (
          <FormField
            control={basicForm.control}
            name="allow_web_search"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-2">
                  <FormLabel className="text-sm font-medium text-gray-700">Web Search</FormLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger type="button">
                        <Info className="h-4 w-4 text-gray-500" />
                      </TooltipTrigger>
                      <TooltipContent className="p-3 max-w-xs bg-slate-800 text-white shadow-lg border border-slate-700 rounded-md">
                        <p className="text-sm">
                          Web search enables this agent to access current internet information beyond its training data.
                        </p>
                        <div className="mt-2 text-sm">
                          <p className="font-medium mb-1">When enabled, the agent can:</p>
                          <ul className="list-disc pl-4 space-y-1">
                            <li>Find up-to-date facts and news</li>
                            <li>Answer questions about recent events</li>
                            <li>Provide citations to information sources</li>
                          </ul>
                        </div>
                        <p className="mt-2 text-sm font-medium text-yellow-300">
                          Note: This feature increases API usage costs.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Web search setting" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="disabled">Disabled</SelectItem>
                      <SelectItem value="enabled">Enabled</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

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
