
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft } from "lucide-react";

// Define form schema
const agentFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  instructions: z.string().optional(),
  restrictions: z.string().optional(),
  business_overview: z.string().optional(),
  services_overview: z.string().optional(),
  important_instructions: z.string().optional(),
  contact_email: z.string().email("Invalid email").optional().or(z.literal("")),
  contact_phone: z.string().optional(),
  contact_website: z.string().url("Invalid URL").optional().or(z.literal("")),
  notification_email: z.string().email("Invalid email").optional().or(z.literal("")),
  is_active: z.boolean().default(true),
});

type AgentFormValues = z.infer<typeof agentFormSchema>;

type AgentFormProps = {
  agent?: any;
  isEditMode?: boolean;
};

const AgentForm = ({ agent, isEditMode = false }: AgentFormProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Initialize form with agent data if editing
  const form = useForm<AgentFormValues>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: isEditMode && agent
      ? {
          title: agent.title || "",
          description: agent.description || "",
          instructions: agent.instructions || "",
          restrictions: agent.restrictions || "",
          business_overview: agent.business_overview || "",
          services_overview: agent.services_overview || "",
          important_instructions: agent.important_instructions || "",
          contact_email: agent.contact_info?.email || "",
          contact_phone: agent.contact_info?.phone || "",
          contact_website: agent.contact_info?.website || "",
          notification_email: agent.notification_email || "",
          is_active: agent.is_active !== undefined ? agent.is_active : true,
        }
      : {
          title: "",
          description: "",
          instructions: "",
          restrictions: "",
          business_overview: "",
          services_overview: "",
          important_instructions: "",
          contact_email: "",
          contact_phone: "",
          contact_website: "",
          notification_email: "",
          is_active: true,
        },
  });

  const onSubmit = async (values: AgentFormValues) => {
    if (!user || !organization) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in with an organization to create agents.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare contact info
      const contact_info = {
        email: values.contact_email || null,
        phone: values.contact_phone || null,
        website: values.contact_website || null,
      };

      if (isEditMode && agent) {
        // Update existing agent
        const { error } = await supabase
          .from("agents")
          .update({
            title: values.title,
            description: values.description || null,
            instructions: values.instructions || null,
            restrictions: values.restrictions || null,
            business_overview: values.business_overview || null,
            services_overview: values.services_overview || null,
            important_instructions: values.important_instructions || null,
            contact_info,
            notification_email: values.notification_email || null,
            is_active: values.is_active,
            updated_at: new Date().toISOString(),
          })
          .eq("id", agent.id);

        if (error) throw error;

        toast({
          title: "Agent updated",
          description: "The agent has been updated successfully.",
        });
        
        navigate(`/agents/${agent.id}`);
      } else {
        // Create new agent
        const { data, error } = await supabase
          .from("agents")
          .insert({
            title: values.title,
            description: values.description || null,
            instructions: values.instructions || null,
            restrictions: values.restrictions || null,
            business_overview: values.business_overview || null,
            services_overview: values.services_overview || null,
            important_instructions: values.important_instructions || null,
            contact_info,
            notification_email: values.notification_email || null,
            is_active: values.is_active,
            organization_id: organization.id,
            created_by: user.id,
          })
          .select()
          .single();

        if (error) throw error;

        toast({
          title: "Agent created",
          description: "Your new agent has been created successfully.",
        });
        
        navigate(`/agents/${data.id}`);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error saving agent",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center mb-6">
        <Button variant="ghost" onClick={() => navigate("/agents")} className="mr-2">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Agents
        </Button>
        <h1 className="text-3xl font-bold">{isEditMode ? "Edit Agent" : "Create Agent"}</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Tabs defaultValue="basic">
            <TabsList className="grid grid-cols-5 mb-8">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="instructions">Instructions</TabsTrigger>
              <TabsTrigger value="business">Business Info</TabsTrigger>
              <TabsTrigger value="guidelines">Guidelines</TabsTrigger>
              <TabsTrigger value="contact">Contact Info</TabsTrigger>
            </TabsList>
            
            <TabsContent value="basic">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Set the basic details of your AI agent.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title *</FormLabel>
                        <FormControl>
                          <Input placeholder="Customer Support Agent" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="A brief description of what this agent does"
                            className="min-h-32"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="is_active"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Active Status
                          </FormLabel>
                          <FormDescription>
                            Inactive agents won't be available for interactions.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="instructions">
              <Card>
                <CardHeader>
                  <CardTitle>Instructions & Restrictions</CardTitle>
                  <CardDescription>
                    Define how your agent should respond and what it should avoid.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instructions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Specific instructions for how the agent should respond"
                            className="min-h-32"
                            {...field}
                            value={field.value || ''}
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
                        <FormLabel>Restrictions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Topics or information the agent should avoid discussing"
                            className="min-h-32"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="business">
              <Card>
                <CardHeader>
                  <CardTitle>Business Information</CardTitle>
                  <CardDescription>
                    Provide information about your business for the agent to reference.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="business_overview"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business Overview</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="General information about your company"
                            className="min-h-32"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="services_overview"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Services Overview</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Description of products or services your company offers"
                            className="min-h-32"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="guidelines">
              <Card>
                <CardHeader>
                  <CardTitle>Important Guidelines</CardTitle>
                  <CardDescription>
                    Critical instructions that your agent must follow.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="important_instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Important Instructions</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Critical guidelines that should never be violated"
                            className="min-h-40"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="contact">
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                  <CardDescription>
                    Provide contact details that the agent can share when needed.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="contact_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Email</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="support@example.com" 
                            type="email"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="contact_phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Phone</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="+1 (555) 123-4567" 
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="contact_website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://example.com" 
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="notification_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notification Email</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="alerts@example.com" 
                            type="email"
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
          
          <div className="flex justify-end gap-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => navigate("/agents")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-1">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving...
                </span>
              ) : (
                <span>{isEditMode ? "Update Agent" : "Create Agent"}</span>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default AgentForm;
