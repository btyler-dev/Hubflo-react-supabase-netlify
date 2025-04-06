
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useEffect } from "react";
import { useAutoSave } from "@/hooks/useAutoSave";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import * as z from "zod";

// Create a simple schema just for this form's fields
const formSchema = z.object({
  instructions: z.string().optional(),
  restrictions: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type GeneralInstructionsFormProps = {
  agent: any;
  updateAgent: (data: Partial<any>) => Promise<boolean>;
};

const GeneralInstructionsForm = ({ agent, updateAgent }: GeneralInstructionsFormProps) => {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      instructions: agent.instructions || "",
      restrictions: agent.restrictions || "",
    },
  });

  const { isSaving, setDirty, forceSave } = useAutoSave({
    onSave: async () => {
      const data = form.getValues();
      const updateData = {
        instructions: data.instructions,
        restrictions: data.restrictions,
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
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-medium text-gray-700">Instructions</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter specific instructions for your agent"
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
              name="restrictions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-medium text-gray-700">Restrictions</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter restrictions for your agent"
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
