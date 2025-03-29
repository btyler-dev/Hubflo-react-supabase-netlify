
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useEffect } from "react";
import { useAutoSave } from "@/hooks/useAutoSave";
import { agentFormSchema, AgentFormValues } from "../../form/AgentFormSchema";
import { Card, CardContent } from "@/components/ui/card";

type GeneralInstructionsFormProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const GeneralInstructionsForm = ({ agent, updateAgent }: GeneralInstructionsFormProps) => {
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

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <Form {...form}>
          <form className="space-y-6">
            <FormField
              control={form.control}
              name="general_instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-medium text-gray-700">General Instructions</FormLabel>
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
                  <FormLabel className="text-base font-medium text-gray-700">General Restrictions</FormLabel>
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
                  <FormLabel className="text-base font-medium text-gray-700">Tone of Voice</FormLabel>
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

            {isSaving && (
              <div className="flex items-center justify-end">
                <span className="text-sm text-muted-foreground">
                  Auto-saving...
                </span>
              </div>
            )}
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default GeneralInstructionsForm;
