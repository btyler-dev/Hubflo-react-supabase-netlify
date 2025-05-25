import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Trash2, Plus, Building, AlertCircle, Power, Users, BookTemplate, Copy, ExternalLink, MessageCircle, Edit, TrendingUp, Calendar } from "lucide-react";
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
  const [agentStats, setAgentStats] = useState<Record<string, {
    total: number;
    last30Days: number;
    last24Hours: number;
  }>>({});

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

  // Function to get gradient color based on agent ID
  const getAgentGradient = (id: string): string => {
    const colors = [
      "from-blue-500 to-blue-700", 
      "from-purple-500 to-purple-700", 
      "from-pink-500 to-pink-700", 
      "from-green-500 to-green-700", 
      "from-amber-400 to-amber-600", 
      "from-cyan-500 to-cyan-700", 
      "from-indigo-500 to-indigo-700", 
      "from-rose-500 to-rose-700",
      "from-emerald-500 to-emerald-700",
      "from-orange-500 to-orange-700"
    ];
    
    const index = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    return `bg-gradient-to-br ${colors[index]}`;
  };

  // Function to fetch agent statistics
  const fetchAgentStats = async (agentId: string) => {
    try {
      const now = new Date();
      const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Fetch total conversations
      const { count: totalCount } = await supabase
        .from("conversations")
        .select("*", { count: 'exact', head: true })
        .eq("agent_id", agentId);

      // Fetch last 30 days conversations
      const { count: last30DaysCount } = await supabase
        .from("conversations")
        .select("*", { count: 'exact', head: true })
        .eq("agent_id", agentId)
        .gte("created_at", last30Days.toISOString());

      // Fetch last 24 hours conversations
      const { count: last24HoursCount } = await supabase
        .from("conversations")
        .select("*", { count: 'exact', head: true })
        .eq("agent_id", agentId)
        .gte("created_at", last24Hours.toISOString());

      return {
        total: totalCount || 0,
        last30Days: last30DaysCount || 0,
        last24Hours: last24HoursCount || 0
      };
    } catch (error) {
      console.error("Error fetching agent stats:", error);
      return { total: 0, last30Days: 0, last24Hours: 0 };
    }
  };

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

      // Fetch detailed stats for each agent
      if (data && data.length > 0) {
        const statsPromises = data.map(async (agent: any) => {
          const stats = await fetchAgentStats(agent.id);
          return { agentId: agent.id, stats };
        });

        const statsResults = await Promise.all(statsPromises);
        const statsMap = statsResults.reduce((acc, { agentId, stats }) => {
          acc[agentId] = stats;
          return acc;
        }, {} as Record<string, any>);

        setAgentStats(statsMap);
      }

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

    setIsDeleting(true);
    try {
      const { error } = await deleteAgent(deleteAgentId, organization?.id || "");
      if (error) throw error;

      toast({
        title: "Agent deleted",
        description: "The agent has been successfully deleted."
      });

      setIsDeleteDialogOpen(false);
      setDeleteAgentId(null);
      await fetchAgentsData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete agent",
        description: error.message || "An unexpected error occurred."
      });
    } finally {
      setIsDeleting(false);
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

  const handleViewConversations = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    navigate(`/agents/${agentId}`, { state: { activeTab: 'conversations' } });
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
      
      <div className="container mx-auto py-6 max-w-[65rem]">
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
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse h-32 border border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center gap-6">
                    <div className="h-20 w-20 bg-muted rounded-full"></div>
                    <div className="flex-1 space-y-3">
                      <div className="h-6 bg-muted rounded w-48"></div>
                      <div className="h-4 bg-muted rounded w-32"></div>
                      <div className="flex gap-4">
                        <div className="h-4 bg-muted rounded w-20"></div>
                        <div className="h-4 bg-muted rounded w-20"></div>
                        <div className="h-4 bg-muted rounded w-20"></div>
                      </div>
                    </div>
                  </div>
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
          <div className="space-y-6">
            {agents.map((agent) => {
              const stats = agentStats[agent.id] || { total: 0, last30Days: 0, last24Hours: 0 };
              const isActive = agent.is_active;
              const gradientClass = getAgentGradient(agent.id);

              return (
                <Card 
                  key={agent.id} 
                  className="group hover:shadow-lg transition-all duration-300 cursor-pointer border border-gray-200 hover:border-gray-300"
                  onClick={() => handleNavigateToDetail(agent.id)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center gap-6">
                      {/* Avatar Column */}
                      <div className="flex-shrink-0">
                        <div className={`relative p-0.5 rounded-full ${gradientClass}`}>
                          <Avatar className="h-20 w-20 border border-white">
                            <AvatarImage src={agent.avatar_url || ""} />
                            <AvatarFallback 
                              className="text-lg font-bold text-white"
                              style={{ backgroundColor: `${getConsistentColor(agent.id)}80` }}
                            >
                              {getInitials(agent.agent_name || agent.title)}
                            </AvatarFallback>
                          </Avatar>
                          {isActive && (
                            <div className="absolute -bottom-1 -right-1 h-6 w-6 bg-green-500 border-2 border-white rounded-full"></div>
                          )}
                        </div>
                      </div>

                      {/* Content Column */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            {/* Main Title (Agent Name) */}
                            <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                              {agent.agent_name || agent.title}
                            </h3>
                            
                            {/* Subtitle (Title/Description) */}
                            <p className="text-sm text-gray-600 mt-1 truncate">
                              {agent.title}
                            </p>

                            {/* Stats Row */}
                            <div className="flex items-center gap-6 mt-4 text-sm text-gray-500">
                              <div className="flex items-center gap-2">
                                <MessageCircle className="h-4 w-4" />
                                <span className="font-medium">{stats.total}</span>
                                <span>conversations</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                <span className="font-medium">{stats.last30Days}</span>
                                <span>last 30 days</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <TrendingUp className="h-4 w-4" />
                                <span className="font-medium">{stats.last24Hours}</span>
                                <span>last 24h</span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 ml-4">
                            <Button
                              onClick={(e) => handleViewConversations(e, agent.id)}
                              variant="outline"
                              size="sm"
                            >
                              <MessageCircle className="h-4 w-4 mr-2" />
                              View Conversations
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => copyAgentLink(e, agent.id)}
                              className="text-gray-600 hover:text-gray-800"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/agents/${agent.id}?tab=settings`);
                              }}
                              className="text-gray-600 hover:text-gray-800"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Delete Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Agent</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete the agent and all its conversations.
                <br /><br />
                Please type <strong>delete</strong> to confirm.
              </DialogDescription>
            </DialogHeader>
            
            <div className="py-4">
              <Label htmlFor="deleteConfirm" className="text-sm font-medium">
                Type "delete" to confirm:
              </Label>
              <Input
                id="deleteConfirm"
                value={deleteConfirmText}
                onChange={handleDeleteConfirmChange}
                placeholder="delete"
                className="mt-2"
                disabled={isDeleting}
              />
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
