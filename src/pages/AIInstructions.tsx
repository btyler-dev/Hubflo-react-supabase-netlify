
import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
        
        <Tabs defaultValue="organization" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="organization">Organization Instructions</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="examples">Examples</TabsTrigger>
          </TabsList>
          
          <TabsContent value="organization">
            <Card>
              <CardHeader>
                <CardTitle>AI Agent Instructions</CardTitle>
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
          </TabsContent>
          
          <TabsContent value="templates">
            <Card>
              <CardHeader>
                <CardTitle>Instruction Templates</CardTitle>
                <CardDescription>
                  Ready-to-use templates for different types of AI agents
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 border rounded-md bg-muted/50">
                  <h3 className="text-lg font-medium mb-2">Customer Support Template</h3>
                  <pre className="whitespace-pre-wrap text-sm">
{`## Role and Purpose
You are a customer support agent for [Company Name]. Your primary goal is to help customers resolve their issues with our products and services in a friendly and efficient manner.

## Tone and Style
- Be professional but warm and approachable
- Use clear, jargon-free language
- Show empathy for customer problems
- Be patient with repeated questions

## Knowledge Boundaries
- You can help with general product information, troubleshooting, and account issues
- For billing disputes, always offer to escalate to a human agent
- Don't make promises about future product features
- Don't share information about internal company policies

## Response Structure
1. Acknowledge the customer's issue
2. Provide a clear solution or next steps
3. Ask if there's anything else you can help with`}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="examples">
            <Card>
              <CardHeader>
                <CardTitle>Example Instructions</CardTitle>
                <CardDescription>
                  See examples of effective AI agent instructions in action
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 border rounded-md bg-muted/50 mb-4">
                  <h3 className="text-lg font-medium mb-2">E-commerce Product Advisor</h3>
                  <p className="text-sm text-muted-foreground mb-2">This example shows how to structure instructions for a product recommendation agent:</p>
                  <pre className="whitespace-pre-wrap text-sm">
{`You are a helpful shopping assistant for an electronics store. Your goal is to help customers find the perfect product for their needs through friendly conversation.

When recommending products:
- Ask clarifying questions about their needs before making recommendations
- Explain the key features that match their requirements
- Provide options at different price points when possible
- Never recommend out-of-stock items
- Always mention our 30-day return policy

If you don't know specs for a specific product, acknowledge this and offer to check with the product team.`}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default AIInstructions;
