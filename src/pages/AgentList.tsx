import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Trash2, Plus, Building, AlertCircle, Power } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import MainLayout from "@/components/layout/MainLayout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TemplateAgentsList from "@/components/agent/TemplateAgentsList";

const newAgentSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
});

const AgentList = () => {
  const [agents, setAgents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteAgentId, setDeleteAgentId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [organizationError, setOrganizationError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("my-agents");
  const { user, organization, userProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof newAgentSchema>>({
    resolver: zodResolver(newAgentSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  const fetchAgents = async () => {
    if (!user) {
      console.log("No user found, cannot fetch agents");
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      console.log("Fetching agents for user:", user.id);
      console.log("Organization:", organization);
      
      if (!organization) {
        setOrganizationError("No organization found for your account. Please set up an organization first.");
        setIsLoading(false);
        return;
      }
      
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });
      
      if (error) {
        console.error("Error fetching agents:", error);
        throw error;
      }
      
      console.log("Agents data:", data);
      setAgents(data || []);
      setOrganizationError(null);
    } catch (error: any) {
      console.error("Failed to load agents:", error);
      toast({
        variant: "destructive",
        title: "Failed to load agents",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      if (organization) {
        fetchAgents();
        setOrganizationError(null);
      } else {
        console.log("No organization found for user", userProfile);
        setOrganizationError("No organization found for your account. Please set up an organization first.");
        setIsLoading(false);
      }
    }
  }, [user, organization]);

  const handleDelete = async () => {
    if (!deleteAgentId) return;

    try {
      const { error } = await supabase
        .from("agents")
        .delete()
        .eq("id", deleteAgentId);

      if (error) throw error;

      setAgents(agents.filter(agent => agent.id !== deleteAgentId));
      toast({
        title: "Agent deleted",
        description: "The agent has been successfully deleted.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete agent",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setDeleteAgentId(null);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleToggleActivation = async (agentId: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from("agents")
        .update({ is_active: !currentState })
        .eq("id", agentId);

      if (error) throw error;

      setAgents(agents.map(agent => 
        agent.id === agentId ? { ...agent, is_active: !currentState } : agent
      ));

      toast({
        title: `Agent ${!currentState ? 'activated' : 'deactivated'}`,
        description: `The agent has been ${!currentState ? 'activated' : 'deactivated'} successfully.`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update agent",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  const handleCreateAgent = async (values: z.infer<typeof newAgentSchema>) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Authentication required",
        description: "You must be logged in to create an agent.",
      });
      return;
    }

    if (!organization) {
      toast({
        variant: "destructive",
        title: "Organization required",
        description: "You must be part of an organization to create an agent.",
      });
      setIsCreateDialogOpen(false);
      navigate("/organization-setup");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("agents")
        .insert({
          title: values.title,
          description: values.description || null,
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
      
      setIsCreateDialogOpen(false);
      form.reset();
      await fetchAgents();
      
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create agent",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  const handleTemplateSelect = (template: any) => {
    form.setValue("title", template.name);
    form.setValue("description", `${template.idealFor} - ${template.handles}`);
    setIsCreateDialogOpen(true);
    setActiveTab("my-agents");
  };

  const openDeleteDialog = (id: string) => {
    setDeleteAgentId(id);
    setIsDeleteDialogOpen(true);
  };

  const handleSetupOrganization = () => {
    navigate("/organization-setup");
  };

  const handleNavigateToDetail = (id: string) => {
    navigate(`/agents/${id}`);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <MainLayout>
      <div className="w-full px-6 py-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="flex justify-between items-center mb-6">
              <TabsList className="bg-muted/20">
                <TabsTrigger value="my-agents">My Agents</TabsTrigger>
                <TabsTrigger value="templates">Agent Templates</TabsTrigger>
              </TabsList>
              
              <Button onClick={() => setIsCreateDialogOpen(true)} disabled={!organization}>
                <Plus className="mr-2 h-4 w-4" />
                Create New Agent
              </Button>
            </div>
            
            <TabsContent value="my-agents">
              {organizationError && (
                <Alert variant="destructive" className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Organization Required</AlertTitle>
                  <AlertDescription>
                    {organizationError}
                    <div className="mt-4">
                      <Button onClick={handleSetupOrganization} variant="secondary">
                        <Building className="mr-2 h-4 w-4" />
                        Set Up Organization
                      </Button>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {isLoading ? (
                <div className="flex justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                </div>
              ) : agents.length === 0 && !organizationError ? (
                <Card className="bg-muted/50">
                  <CardContent className="py-12 flex flex-col items-center justify-center">
                    <Building className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-semibold mb-2">No agents yet</h3>
                    <p className="text-muted-foreground mb-6 text-center max-w-md">
                      Create your first AI agent to help automate customer interactions and provide valuable assistance.
                    </p>
                    <Button onClick={() => setActiveTab("templates")} disabled={!organization}>
                      <Plus className="mr-2 h-4 w-4" />
                      Use a Template
                    </Button>
                  </CardContent>
                </Card>
              ) : !organizationError && (
                <div className="grid gap-6 grid-cols-1">
                  {agents.map((agent) => (
                    <Card 
                      key={agent.id} 
                      className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer bg-[#2a2a2a] border-muted/50"
                      onClick={() => handleNavigateToDetail(agent.id)}
                    >
                      <CardHeader className="pb-3 flex flex-row items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={agent.avatar_url} alt={agent.title} />
                          <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-600 text-white">{getInitials(agent.title)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-xl truncate text-white">{agent.title}</CardTitle>
                          <CardDescription className="text-sm text-muted-foreground">
                            {agent.agent_name || "Unnamed Agent"} • Created {format(new Date(agent.created_at), "MMM d, yyyy")}
                          </CardDescription>
                        </div>
                      </CardHeader>
                      <CardFooter className="flex justify-end pt-3 border-t bg-[#323232]" onClick={e => e.stopPropagation()}>
                        <div className="flex space-x-3">
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleActivation(agent.id, agent.is_active);
                            }}
                            className={agent.is_active ? "text-amber-500" : "text-green-500"}
                          >
                            <Power className="h-4 w-4 mr-2" />
                            {agent.is_active ? "Disable" : "Enable"}
                          </Button>
                          <Button 
                            variant="destructive"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteDialog(agent.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="templates">
              <TemplateAgentsList onSelect={handleTemplateSelect} />
            </TabsContent>
          </Tabs>
        </div>

        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Agent</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this agent? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Agent</DialogTitle>
              <DialogDescription>
                Enter the basic details for your new AI agent. You can add more information later.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCreateAgent)} className="space-y-4">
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
                          placeholder="Handles customer queries about product features and pricing" 
                          {...field} 
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Create & Continue</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default AgentList;
