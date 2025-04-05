
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useEffect } from "react";
import { useAutoSave } from "@/hooks/useAutoSave";
import { agentFormSchema, AgentFormValues } from "../../form/AgentFormSchema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
    },
  });

  const { isSaving, setDirty, forceSave } = useAutoSave({
    onSave: async () => {
      const data = form.getValues();
      const updateData = {
        general_instructions: data.general_instructions,
        general_restrictions: data.general_restrictions,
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

            <div className="flex justify-between">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => forceSave()} 
                disabled={isSaving || !form.formState.isDirty}
                size="sm"
              >
                Save Changes
              </Button>
              
              {isSaving && (
                <div className="flex items-center justify-end">
                  <span className="text-sm text-muted-foreground flex items-center">
                    <div className="h-3 w-3 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Auto-saving...
                  </span>
                </div>
              )}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default GeneralInstructionsForm;
