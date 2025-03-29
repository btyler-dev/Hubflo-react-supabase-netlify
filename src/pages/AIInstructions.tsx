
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
import { Button } from "@/components/ui/button";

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

  const onSubmit = async (data: FormValues) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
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

      toast({
        title: "AI instructions updated",
        description: "Your agent instructions have been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update AI instructions",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-6">AI Agent Instructions</h1>
        
        <Card>
          <CardHeader>
            <CardTitle>Organization Instructions</CardTitle>
            <CardDescription>
              Define default behavior for all agents in your organization
            </CardDescription>
          </CardHeader>
          <CardContent>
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
                          placeholder="Enter general instructions for all agents" 
                          className="min-h-32"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading} 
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
                          placeholder="Enter general restrictions for all agents" 
                          className="min-h-32"
                          {...field}
                          value={field.value || ''}
                          disabled={isLoading} 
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
                          value={field.value || ''}
                          disabled={isLoading} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <span className="flex items-center gap-1">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Saving...
                    </span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default AIInstructions;
