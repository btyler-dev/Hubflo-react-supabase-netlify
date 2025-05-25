import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Trash2, Plus, Building, AlertCircle, Power, Users, BookTemplate, Copy, ExternalLink, MessageCircle } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { getConsistentColor } from "@/lib/utils";
import { LucideIconByName, IconMap } from "@/components/ui/lucide-icons";
import { fetchAgents, clearAllCaches, deleteAgent } from "@/services/templateService";

import AgentCreationModal from "@/components/agent/AgentCreationModal";

import PageHeader from "@/components/layout/PageHeader";


const newAgentSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional()
});

const AgentList = () => {
  const [agents, setAgents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteAgentId, setDeleteAgentId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [organizationError, setOrganizationError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("my-agents");
  const [conversationCounts, setConversationCounts] = useState<Record<string, number>>({});
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [selectedAgentName, setSelectedAgentName] = useState("");
  const [isDeleteButtonDisabled, setIsDeleteButtonDisabled] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  // Keep reference to whether templates have been loaded
  const templatesLoadedRef = useRef(false);

  const { user, organization, userProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof newAgentSchema>>({
    resolver: zodResolver(newAgentSchema),
    defaultValues: {
      title: "",
      description: ""
    }
  });

  const fetchAgentsData = async () => {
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

      // Use the templateService function to fetch agents with caching
      const { data, conversationCounts: counts, error } = await fetchAgents(
        organization.id,
        { includeConversationCounts: true }
      );

      if (error) {
        console.error("Error fetching agents:", error);
        throw error;
      }

      console.log("Agents data:", data);
      setAgents(data || []);
      setConversationCounts(counts || {});
      setOrganizationError(null);
    } catch (error: any) {
      console.error("Failed to load agents:", error);
      toast({
        variant: "destructive",
        title: "Failed to load agents",
        description: error.message || "An unexpected error occurred."
      });
    } finally {
      setIsLoading(false);
    }
  };

  // This effect should remain to fetch agents when the component mounts
  useEffect(() => {
    if (user) {
      if (organization) {
        fetchAgentsData();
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
      setIsDeleting(true);

      if (!organization) {
        throw new Error("Organization ID is required");
      }

      // Call the deleteAgent function from templateService
      const { error, success } = await deleteAgent(deleteAgentId, organization.id);

      if (error) {
        throw new Error(typeof error === 'string' ? error : "Failed to delete agent");
      }

      if (success) {
        setAgents(agents.filter(agent => agent.id !== deleteAgentId));

        toast({
          title: "Agent deleted",
          description: "The agent has been successfully deleted."
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete agent",
        description: error.message || "An unexpected error occurred."
      });
    } finally {
      setIsDeleting(false);
      setDeleteAgentId(null);
      setIsDeleteDialogOpen(false);
      setDeleteConfirmText("");
      setSelectedAgentName("");
      setIsDeleteButtonDisabled(true);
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

      // Clear caches since we've modified the agents
      clearAllCaches();

      toast({
        title: `Agent ${!currentState ? 'activated' : 'deactivated'}`,
        description: `The agent has been ${!currentState ? 'activated' : 'deactivated'} successfully.`
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to update agent",
        description: error.message || "An unexpected error occurred."
      });
    }
  };

  const handleCreateAgent = async (values: z.infer<typeof newAgentSchema>) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Authentication required",
        description: "You must be logged in to create an agent."
      });
      return;
    }

    if (!organization) {
      toast({
        variant: "destructive",
        title: "Organization required",
        description: "You must be part of an organization to create an agent."
      });
      setIsCreateModalOpen(false);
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
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;

      // Clear caches since we've added a new agent
      clearAllCaches();

      toast({
        title: "Agent created",
        description: "Your new agent has been created successfully."
      });

      setIsCreateModalOpen(false);
      form.reset();
      await fetchAgentsData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create agent",
        description: error.message || "An unexpected error occurred."
      });
    }
  };

  const handleTemplateSelect = (template: any) => {
    navigate('/agents/create', {
      state: {
        templateData: template
      }
    });
  };

  const openDeleteDialog = (id: string, name: string) => {
    setDeleteAgentId(id);
    setSelectedAgentName(name);
    setDeleteConfirmText("");
    setIsDeleteButtonDisabled(true);
    setIsDeleteDialogOpen(true);
  };

  const handleSetupOrganization = () => {
    navigate("/organization-setup");
  };

  const handleNavigateToDetail = (id: string) => {
    navigate(`/agents/${id}`);
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().substring(0, 2);
  };

  const copyAgentLink = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    const url = `${window.location.origin}/chat/${agentId}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Link copied",
      description: "Agent link has been copied to clipboard"
    });
  };

  const openAgentChat = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    window.open(`/chat/${agentId}`, '_blank');
  };

  const handleDeleteConfirmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDeleteConfirmText(e.target.value);
    setIsDeleteButtonDisabled(e.target.value.toLowerCase() !== "delete");
  };

  return (
    <MainLayout>
      <PageHeader title="Agents" />
      
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-semibold">My Agents</h1>
          </div>
          
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            disabled={!organization}
            size="sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create New Agent
          </Button>
        </div>

        {/* Organization Error Alert */}
        {organizationError && (
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Organization Setup Required</AlertTitle>
            <AlertDescription className="flex flex-col gap-2">
              <span>{organizationError}</span>
              <Button onClick={handleSetupOrganization} size="sm" className="w-fit">
                Set up organization
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-3 bg-muted rounded w-full mb-2"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : organizationError ? null : agents.length === 0 ? (
          <Card className="bg-muted/50">
            <CardContent className="py-12 flex flex-col items-center justify-center">
              <Building className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No agents yet</h3>
              <p className="text-muted-foreground mb-6 text-center max-w-md">
                Create your first AI agent to help automate customer interactions and provide valuable assistance.
              </p>
              <Button onClick={() => setIsCreateModalOpen(true)} disabled={!organization}>
                <Plus className="mr-2 h-4 w-4" />
                Create New Agent
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent) => {
              const createdDate = new Date(agent.created_at);
              const isRecent = Date.now() - createdDate.getTime() < 7 * 24 * 60 * 60 * 1000; // 7 days
              const conversationCount = conversationCounts[agent.id] || 0;
              const isActive = agent.is_active;

              return (
                <Card key={agent.id} className="group hover:shadow-lg transition-all duration-200 border-l-4" style={{
                  borderLeftColor: getConsistentColor(agent.id)
                }}>
                  <CardHeader className="relative">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={agent.avatar_url || ""} />
                            <AvatarFallback style={{ backgroundColor: getConsistentColor(agent.id) }}>
                              {agent.title.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors cursor-pointer" 
                                     onClick={() => handleNavigateToDetail(agent.id)}>
                            {agent.title}
                          </CardTitle>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          {!isActive && (
                            <Badge variant="secondary" className="text-xs bg-gray-100">
                              <Power className="h-3 w-3 mr-1" />
                              Inactive
                            </Badge>
                          )}
                          {isRecent && (
                            <Badge variant="outline" className="text-xs border-green-200 text-green-700 bg-green-50">
                              New
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-sm text-muted-foreground line-clamp-2">
                          {agent.description || "No description provided"}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                      <span>Created {format(createdDate, "MMM d, yyyy")}</span>
                      <div className="flex items-center gap-1">
                        <MessageCircle className="h-3 w-3" />
                        <span>{conversationCount} conversation{conversationCount !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-0">
                    <div className="flex gap-2 w-full">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleNavigateToDetail(agent.id)}
                      >
                        View Details
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(agent.id, agent.title)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}

        <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => {
          if (!open) {
            // Reset all state when dialog is closed
            setDeleteConfirmText("");
            setSelectedAgentName("");
            setIsDeleteButtonDisabled(true);
          }
          setIsDeleteDialogOpen(open);
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Agent</DialogTitle>
              <DialogDescription className="mt-2">
                This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="py-2 space-y-4">
              <div className="p-3 bg-red-50 rounded-md border border-red-200">
                <div className="font-medium text-red-800">You are deleting:</div>
                <div className="text-red-600 font-medium mt-1">{selectedAgentName}</div>
              </div>

              <div>
                <label htmlFor="confirm-delete" className="text-sm font-medium">
                  To confirm, type <span className="font-bold">delete</span> below:
                </label>
                <Input
                  id="confirm-delete"
                  className="mt-2"
                  placeholder="delete"
                  value={deleteConfirmText}
                  onChange={handleDeleteConfirmChange}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsDeleteDialogOpen(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleteButtonDisabled || isDeleting}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isDeleting ? (
                  <>
                    <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Deleting...
                  </>
                ) : "Delete Agent"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AgentCreationModal 
          isOpen={isCreateModalOpen} 
          onClose={() => setIsCreateModalOpen(false)} 
        />
      </div>
    </MainLayout>
  );
};

export default AgentList;
