
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useAutoSave } from "@/hooks/useAutoSave";

const instructionsSchema = z.object({
  general_instructions: z.string().optional(),
  general_restrictions: z.string().optional(),
  tone_of_voice: z.string().optional(),
});

type FormValues = z.infer<typeof instructionsSchema>;

const AIInstructions = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(instructionsSchema),
    defaultValues: {
      general_instructions: organization?.general_instructions || "",
      general_restrictions: organization?.general_restrictions || "",
      tone_of_voice: organization?.tone_of_voice || "",
    },
  });

  // Update form values when organization data changes
  useEffect(() => {
    if (organization) {
      form.reset({
        general_instructions: organization.general_instructions || "",
        general_restrictions: organization.general_restrictions || "",
        tone_of_voice: organization.tone_of_voice || "",
      });
    }
  }, [organization, form]);

  const saveChanges = async (data: FormValues): Promise<boolean> => {
    if (!organization?.id) return false;
    
    try {
      // Update the organization
      const { error: updateError } = await supabase
        .from("organizations")
        .update({ 
          general_instructions: data.general_instructions || null,
          general_restrictions: data.general_restrictions || null,
          tone_of_voice: data.tone_of_voice || null,
        })
        .eq("id", organization.id);

      if (updateError) throw updateError;

      // Refresh the profile to get the updated organization data
      await refreshProfile();
      return true;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update AI instructions",
        description: error.message || "An unexpected error occurred.",
      });
      return false;
    }
  };

  const { isSaving, setDirty } = useAutoSave({
    onSave: async () => {
      const values = form.getValues();
      return await saveChanges(values);
    },
    successMessage: "AI instructions saved automatically",
    errorMessage: "Failed to auto-save AI instructions",
  });

  // Set up form change subscriptions for auto-save
  useEffect(() => {
    const subscription = form.watch(() => {
      setDirty();
    });
    
    return () => subscription.unsubscribe();
  }, [form, setDirty]);

  return (
    <MainLayout>
      <div className="container mx-auto p-3 md:p-4 lg:p-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">AI Agent Instructions</h1>
        
        <Card>
          <CardHeader className="p-3 md:p-4 lg:p-5 pb-0 md:pb-0 lg:pb-0">
            <CardTitle className="text-xl md:text-2xl font-semibold text-gray-800">Organization Instructions</CardTitle>
            <CardDescription>
              Define default behavior for all agents in your organization
            </CardDescription>
          </CardHeader>
          <CardContent className="p-3 md:p-4 lg:p-5 space-y-4">
            <Form {...form}>
              <form className="space-y-4">
                <FormField
                  control={form.control}
                  name="general_instructions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-medium text-gray-700">General Instructions</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter general instructions for all agents" 
                          className="min-h-32"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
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
                          placeholder="Enter general restrictions for all agents" 
                          className="min-h-32"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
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
                          value={field.value || ''}
                          disabled={isLoading || isSaving} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {isSaving && (
                  <div className="flex justify-end">
                    <span className="text-sm text-muted-foreground">
                      Auto-saving...
                    </span>
                  </div>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default AIInstructions;
