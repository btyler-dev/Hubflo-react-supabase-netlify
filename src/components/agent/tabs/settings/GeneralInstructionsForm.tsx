
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { agentFormSchema, AgentFormValues } from "../../form/AgentFormSchema";
import { Input } from "@/components/ui/input";
import { useEffect } from "react";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Save } from "lucide-react";

type GeneralInstructionsFormProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const GeneralInstructionsForm = ({ agent, updateAgent }: GeneralInstructionsFormProps) => {
  const { toast } = useToast();
  
  const form = useForm<AgentFormValues>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: {
      general_instructions: agent.general_instructions || "",
      general_restrictions: agent.general_restrictions || "",
      tone_of_voice: agent.tone_of_voice || "",
    },
  });

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const data = form.getValues();
      const updateData = {
        general_instructions: data.general_instructions,
        general_restrictions: data.general_restrictions,
        tone_of_voice: data.tone_of_voice
      };
      return await updateAgent(updateData);
    },
    successMessage: "Settings saved automatically",
    errorMessage: "Failed to auto-save settings",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  const onSubmit = async (data: AgentFormValues) => {
    const updateData = {
      general_instructions: data.general_instructions,
      general_restrictions: data.general_restrictions,
      tone_of_voice: data.tone_of_voice
    };

    const success = await updateAgent(updateData);

    if (success) {
      toast({
        title: "Settings updated",
        description: "General instructions have been saved successfully.",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="general_instructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>General Instructions</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter general instructions for your agent"
                  className="min-h-32"
                  {...field}
                  value={field.value || ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="general_restrictions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>General Restrictions</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter general restrictions for your agent"
                  className="min-h-32"
                  {...field}
                  value={field.value || ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tone_of_voice"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tone of Voice</FormLabel>
              <FormControl>
                <Input 
                  placeholder="e.g., Professional, Friendly, Casual"
                  {...field}
                  value={field.value || ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center justify-end">
          <Button type="submit" disabled={isSaving}>
            {isSaving && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent mr-2"></div>
            )}
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
          {isSaving && (
            <span className="ml-2 text-sm text-muted-foreground">
              Auto-saving...
            </span>
          )}
        </div>
      </form>
    </Form>
  );
};

export default GeneralInstructionsForm;
