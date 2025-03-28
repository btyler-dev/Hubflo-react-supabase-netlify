
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const agentFormSchema = z.object({
  title: z.string().min(3, { message: "Title must be at least 3 characters" }),
  description: z.string().optional(),
  instructions: z.string().optional(),
  restrictions: z.string().optional(),
  services_overview: z.string().optional(),
  business_overview: z.string().optional(),
  important_instructions: z.string().optional(),
  notification_email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal('')),
  contact_info: z.object({
    phone: z.string().optional(),
    email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal('')),
    website: z.string().url({ message: "Invalid URL" }).optional().or(z.literal('')),
  }).optional(),
  is_active: z.boolean().default(true),
});

type AgentFormValues = z.infer<typeof agentFormSchema>;

interface AgentFormProps {
  agent?: any;
  isEditMode?: boolean;
}

const AgentForm = ({ agent, isEditMode = false }: AgentFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Set default values from the agent object if in edit mode
  const defaultValues: Partial<AgentFormValues> = isEditMode && agent
    ? {
        title: agent.title || "",
        description: agent.description || "",
        instructions: agent.instructions || "",
        restrictions: agent.restrictions || "",
        services_overview: agent.services_overview || "",
        business_overview: agent.business_overview || "",
        important_instructions: agent.important_instructions || "",
        notification_email: agent.notification_email || "",
        contact_info: agent.contact_info || { phone: "", email: "", website: "" },
        is_active: agent.is_active !== false, // Default to true if undefined
      }
    : {
        title: "",
        description: "",
        instructions: "",
        restrictions: "",
        services_overview: "",
        business_overview: "",
        important_instructions: "",
        notification_email: "",
        contact_info: { phone: "", email: "", website: "" },
        is_active: true,
      };

  const form = useForm<AgentFormValues>({
    resolver: zodResolver(agentFormSchema),
    defaultValues,
  });

  const onSubmit = async (data: AgentFormValues) => {
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Authentication error",
        description: "You must be logged in to perform this action.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Create or update the agent
      const agentData = {
        ...data,
        organization_id: organization.id,
        created_by: user.id,
        contact_info: data.contact_info || { phone: "", email: "", website: "" },
      };

      let response;
      if (isEditMode && agent) {
        // Update existing agent
        response = await supabase
          .from("agents")
          .update(agentData)
          .eq("id", agent.id)
          .select()
          .single();
      } else {
        // Create new agent
        response = await supabase
          .from("agents")
          .insert(agentData)
          .select()
          .single();
      }

      if (response.error) throw response.error;

      toast({
        title: isEditMode ? "Agent updated" : "Agent created",
        description: isEditMode
          ? "The agent has been successfully updated."
          : "The agent has been successfully created.",
      });

      // Navigate back to the agents list or to the agent detail page
      navigate(isEditMode ? `/agents/${agent.id}` : "/agents");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: isEditMode ? "Failed to update agent" : "Failed to create agent",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center mb-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mr-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold">{isEditMode ? "Edit Agent" : "Create New Agent"}</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid grid-cols-5 mb-6">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="instructions">Instructions</TabsTrigger>
              <TabsTrigger value="business">Business Info</TabsTrigger>
              <TabsTrigger value="guidelines">Important Guidelines</TabsTrigger>
              <TabsTrigger value="contact">Contact Info</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title *</FormLabel>
                        <FormControl>
                          <Input placeholder="My AI Assistant" {...field} />
                        </FormControl>
                        <FormDescription>
                          The name of your AI agent.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="A helpful AI assistant that can answer questions about your business..."
                            className="min-h-[120px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          A brief description of what this agent does.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="instructions" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <FormField
                    control={form.control}
                    name="instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Custom Instructions</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Instructions for how the AI should behave and respond..."
                            className="min-h-[150px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Detailed instructions for how your AI agent should respond to users.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="restrictions"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Restrictions</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Topics or information the AI should avoid discussing..."
                            className="min-h-[150px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Specify topics or information that your AI agent should avoid discussing.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="business" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <FormField
                    control={form.control}
                    name="services_overview"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Services Overview</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Details about the services your business provides..."
                            className="min-h-[150px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Information about the services your business provides.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="business_overview"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Business Overview</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="General information about your business..."
                            className="min-h-[150px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          General information about your business that the AI can use to answer questions.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="guidelines" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <FormField
                    control={form.control}
                    name="important_instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Important Guidelines</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Critical instructions that the AI must follow at all times..."
                            className="min-h-[250px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Critical instructions that your AI agent must follow at all times.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="contact" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <FormField
                    control={form.control}
                    name="contact_info.phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="+1 (555) 123-4567" {...field} />
                        </FormControl>
                        <FormDescription>
                          A phone number that users can contact for more information.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contact_info.email"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Contact Email</FormLabel>
                        <FormControl>
                          <Input placeholder="contact@example.com" {...field} />
                        </FormControl>
                        <FormDescription>
                          An email address that users can contact for more information.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contact_info.website"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com" {...field} />
                        </FormControl>
                        <FormDescription>
                          Your business website URL.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notification_email"
                    render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Notification Email</FormLabel>
                        <FormControl>
                          <Input placeholder="notifications@example.com" {...field} />
                        </FormControl>
                        <FormDescription>
                          Email where you want to receive notifications about this agent's activity.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="mr-2"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                  {isEditMode ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {isEditMode ? "Update Agent" : "Create Agent"}
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default AgentForm;
