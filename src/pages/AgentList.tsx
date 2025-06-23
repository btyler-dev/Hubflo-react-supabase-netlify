import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Trash2,
  Plus,
  Building,
  AlertCircle,
  Power,
  Users,
  BookTemplate,
  Copy,
  ExternalLink,
  MessageCircle,
  Edit,
  TrendingUp,
  Calendar,
  Phone,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import MainLayout from "@/components/layout/MainLayout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TemplateAgentsList from "@/components/agent/TemplateAgentsList";
import { Badge } from "@/components/ui/badge";
import { getConsistentColor } from "@/lib/utils";
import { LucideIconByName, IconMap } from "@/components/ui/lucide-icons";
import {
  fetchAgents,
  clearAllCaches,
  deleteAgent,
} from "@/services/templateService";
import {
  applyAgentDefaults,
  getDefaultFormFields,
} from "@/services/agentDefaults";

import AgentCreationModal from "@/components/agent/AgentCreationModal";
import ArchivedAgentsSection from "@/components/agent/ArchivedAgentsSection";

import PageHeader from "@/components/layout/PageHeader";

const newAgentSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
});

const AgentList = () => {
  const [agents, setAgents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteAgentId, setDeleteAgentId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [organizationError, setOrganizationError] = useState<string | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState<string>("my-agents");
  const [conversationCounts, setConversationCounts] = useState<
    Record<string, number>
  >({});
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [selectedAgentName, setSelectedAgentName] = useState("");
  const [isDeleteButtonDisabled, setIsDeleteButtonDisabled] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [agentStats, setAgentStats] = useState<
    Record<
      string,
      {
        total: number;
        last30Days: number;
        last24Hours: number;
      }
    >
  >({});
  const [agentType, setAgentType] = useState<"chat" | "voice">("chat");

  // Keep reference to whether templates have been loaded
  const templatesLoadedRef = useRef(false);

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

  // Function to get gradient color based on agent ID
  const getAgentGradient = (id: string): string => {
    const colors = [
      "from-blue-100 to-blue-300",
      "from-purple-100 to-purple-300",
      "from-pink-100 to-pink-300",
      "from-green-100 to-green-300",
      "from-amber-100 to-amber-300",
      "from-cyan-100 to-cyan-300",
      "from-indigo-100 to-indigo-300",
      "from-rose-100 to-rose-300",
      "from-emerald-100 to-emerald-300",
      "from-orange-100 to-orange-300",
    ];

    const index =
      id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) %
      colors.length;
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
        .select("*", { count: "exact", head: true })
        .eq("agent_id", agentId);

      // Fetch last 30 days conversations
      const { count: last30DaysCount } = await supabase
        .from("conversations")
        .select("*", { count: "exact", head: true })
        .eq("agent_id", agentId)
        .gte("created_at", last30Days.toISOString());

      // Fetch last 24 hours conversations
      const { count: last24HoursCount } = await supabase
        .from("conversations")
        .select("*", { count: "exact", head: true })
        .eq("agent_id", agentId)
        .gte("created_at", last24Hours.toISOString());

      return {
        total: totalCount || 0,
        last30Days: last30DaysCount || 0,
        last24Hours: last24HoursCount || 0,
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
        setOrganizationError(
          "No organization found for your account. Please set up an organization first.",
        );
        setIsLoading(false);
        return;
      }

      // Use the templateService function to fetch agents with caching
      const {
        data,
        conversationCounts: counts,
        error,
      } = await fetchAgents(organization.id, {
        includeConversationCounts: true,
      });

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
        const statsMap = statsResults.reduce(
          (acc, { agentId, stats }) => {
            acc[agentId] = stats;
            return acc;
          },
          {} as Record<string, any>,
        );

        setAgentStats(statsMap);
      }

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

  // This effect should remain to fetch agents when the component mounts
  useEffect(() => {
    if (user) {
      if (organization) {
        // Only fetch if we don't have agents data or if organization changed
        if (agents.length === 0 || !organization.id) {
          fetchAgentsData();
        }
        setOrganizationError(null);
      } else {
        console.log("No organization found for user", userProfile);
        setOrganizationError(
          "No organization found for your account. Please set up an organization first.",
        );
        setIsLoading(false);
      }
    }
  }, [user, organization?.id]); // Only depend on organization.id, not the full object

  const handleDelete = async () => {
    if (!deleteAgentId) return;

    setIsDeleting(true);
    try {
      const { error } = await deleteAgent(
        deleteAgentId,
        organization?.id || "",
      );
      if (error) throw error;

      toast({
        title: "Agent deleted",
        description: "The agent has been successfully deleted.",
      });

      setIsDeleteDialogOpen(false);
      setDeleteAgentId(null);
      await fetchAgentsData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to delete agent",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActivation = async (
    agentId: string,
    currentState: boolean,
  ) => {
    try {
      const { error } = await supabase
        .from("agents")
        .update({ is_active: !currentState })
        .eq("id", agentId);

      if (error) throw error;

      setAgents(
        agents.map((agent) =>
          agent.id === agentId ? { ...agent, is_active: !currentState } : agent,
        ),
      );

      // Clear caches since we've modified the agents
      clearAllCaches();

      toast({
        title: `Agent ${!currentState ? "activated" : "deactivated"}`,
        description: `The agent has been ${!currentState ? "activated" : "deactivated"} successfully.`,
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
      setIsCreateModalOpen(false);
      navigate("/home");
      return;
    }

    try {
      // Apply default values to the new agent
      const agentWithDefaults = applyAgentDefaults(
        {
          title: values.title,
          description: values.description || null,
        },
        organization.name || "Our Company",
        user.email || "",
        organization.industry_id,
      );

      const { data, error } = await supabase
        .from("agents")
        .insert({
          ...agentWithDefaults,
          organization_id: organization.id,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Create default form fields for the new agent
      const defaultFields = getDefaultFormFields().map((field) => ({
        ...field,
        agent_id: data.id,
      }));

      const { error: fieldsError } = await supabase
        .from("form_fields")
        .insert(defaultFields);

      if (fieldsError) {
        console.error("Error creating default form fields:", fieldsError);
        // Don't fail the whole operation, just log the error
      }

      // Clear caches since we've added a new agent
      clearAllCaches();

      toast({
        title: "Agent created",
        description:
          "Your new agent has been created successfully with default settings.",
      });

      setIsCreateModalOpen(false);
      form.reset();
      await fetchAgentsData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Failed to create agent",
        description: error.message || "An unexpected error occurred.",
      });
    }
  };

  const handleTemplateSelect = (template: any) => {
    navigate("/agents/create", {
      state: {
        templateData: template,
      },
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
    navigate("/home");
  };

  const handleNavigateToDetail = (id: string) => {
    navigate(`/agents/${id}`);
  };

  const handleViewConversations = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    navigate(`/agents/${agentId}`, { state: { activeTab: "conversations" } });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  const copyAgentLink = async (e: React.MouseEvent, agent: any) => {
    e.stopPropagation();
    const url = `${window.location.origin}/${encodeURIComponent(organization?.agent_url)}/${agent.public_id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link copied",
        description: "Agent link has been copied to clipboard",
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Unable to access clipboard",
      });
    }
  };

  const openAgentChat = (e: React.MouseEvent, agent: any) => {
    e.stopPropagation();
    window.open(
      `/${encodeURIComponent(organization?.agent_url)}/${agent.public_id}`,
      "_blank",
    );
  };

  const handleDeleteConfirmChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setDeleteConfirmText(e.target.value);
    setIsDeleteButtonDisabled(e.target.value.toLowerCase() !== "delete");
  };

  return (
    <MainLayout>
      {/* Fixed PageHeader */}
      <PageHeader title="Agents" />

      {/* Scrollable content area */}
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto py-6 max-w-[80rem]">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-semibold">My Agents</h1>
              <Tabs
                value={agentType}
                onValueChange={(value) =>
                  setAgentType(value as "chat" | "voice")
                }
                className="ml-4"
              >
                <TabsList className="bg-gray-100">
                  <TabsTrigger
                    value="chat"
                    className="text-sm flex items-center gap-2"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Chat
                  </TabsTrigger>
                  <TabsTrigger
                    value="voice"
                    className="text-sm flex items-center gap-2"
                  >
                    <Phone className="h-4 w-4" />
                    Voice
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <Button
              onClick={() => setIsCreateModalOpen(true)}
              disabled={!organization || agentType === "voice"}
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
                <Button
                  onClick={handleSetupOrganization}
                  size="sm"
                  className="w-fit"
                >
                  Set up organization
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Main Content */}
          {agentType === "voice" ? (
            <Card className="bg-muted/50">
              <CardContent className="py-12 flex flex-col items-center justify-center">
                <Phone className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  Voice Agents coming soon
                </h3>
                <p className="text-muted-foreground mb-6 text-center max-w-md">
                  Soon you'll be able to create agents to handle phone calls
                  from your leads and clients.
                </p>
              </CardContent>
            </Card>
          ) : isLoading ? (
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="h-32 border border-gray-200">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-6">
                      <div className="h-20 w-20 bg-gray-100 rounded-full"></div>
                      <div className="flex-1 space-y-3">
                        <div className="h-6 bg-gray-100 rounded w-48"></div>
                        <div className="h-4 bg-gray-100 rounded w-32"></div>
                        <div className="flex gap-4">
                          <div className="h-4 bg-gray-100 rounded w-20"></div>
                          <div className="h-4 bg-gray-100 rounded w-20"></div>
                          <div className="h-4 bg-gray-100 rounded w-20"></div>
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
                  Create your first AI agent to help automate customer
                  interactions and provide valuable assistance.
                </p>
                <Button
                  onClick={() => setIsCreateModalOpen(true)}
                  disabled={!organization}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Agent
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {agents.map((agent) => {
                const stats = agentStats[agent.id] || {
                  total: 0,
                  last30Days: 0,
                  last24Hours: 0,
                };
                const isActive = agent.is_active;
                const gradientClass = getAgentGradient(agent.id);

                return (
                  <Card
                    key={agent.id}
                    className="group hover:shadow-md transition-all duration-300 cursor-pointer border border-gray-200 hover:border-gray-300 overflow-hidden"
                    onClick={() => handleNavigateToDetail(agent.id)}
                  >
                    {/* Colored banner */}
                    <div
                      className={`h-20 w-full ${gradientClass.replace("bg-gradient-to-br", "bg-gradient-to-r")}`}
                    ></div>

                    <CardContent className="p-5 relative">
                      {/* Avatar overlapping banner */}
                      <div className="absolute -top-12 left-5">
                        <div
                          className={`relative p-0.5 rounded-full ${gradientClass}`}
                        >
                          <Avatar className="h-32 w-32 border-2 border-white">
                            <AvatarImage src={agent.avatar_url || ""} />
                            <AvatarFallback
                              className="text-xl font-bold text-white"
                              style={{
                                backgroundColor: `${getConsistentColor(agent.id)}80`,
                              }}
                            >
                              {getInitials(agent.agent_name || agent.title)}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                      </div>

                      {/* Content - left aligned */}
                      <div className="text-left">
                        {/* Avatar and Agent Info Row */}
                        <div className="flex items-center gap-6 mb-8">
                          {/* Space for avatar (since it's positioned absolute) */}
                          <div className="w-32 flex-shrink-0"></div>

                          {/* Agent Info Column */}
                          <div className="flex-1 min-w-0">
                            {/* Main Title (Agent Name) */}
                            <h3 className="text-2xl font-bold text-gray-900 truncate">
                              {agent.agent_name || "Set a name"}
                            </h3>

                            {/* Subtitle (Title/Description) */}
                            <p className="text-base text-gray-600 truncate">
                              {agent.title || "Set a title"}
                            </p>
                          </div>
                        </div>

                        {/* Stats without header */}
                        <div className="mb-8">
                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <div className="text-sm text-gray-500 mb-1">
                                Total conv.
                              </div>
                              <div className="text-base font-medium text-gray-900">
                                {stats.total}
                              </div>
                            </div>
                            <div>
                              <div className="text-sm text-gray-500 mb-1">
                                Last 30 days
                              </div>
                              <div className="text-base font-medium text-gray-900">
                                {stats.last30Days}
                              </div>
                            </div>
                            <div>
                              <div className="text-sm text-gray-500 mb-1">
                                Last 24h
                              </div>
                              <div className="text-base font-medium text-gray-900">
                                {stats.last24Hours}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2">
                          <Button
                            onClick={(e) =>
                              handleViewConversations(e, agent.id)
                            }
                            variant="outline"
                            size="sm"
                          >
                            View Conversations
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => copyAgentLink(e, agent)}
                            className="text-gray-600 hover:text-gray-800"
                            title="Copy agent link"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => openAgentChat(e, agent)}
                            className="text-gray-600 hover:text-gray-800"
                            title="Preview agent"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Archived Agents Section */}
          {!isLoading && !organizationError && (
            <ArchivedAgentsSection onUnarchiveSuccess={fetchAgentsData} />
          )}

          {/* Delete Dialog */}
          <Dialog
            open={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Agent</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete the
                  agent and all its conversations.
                  <br />
                  <br />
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
                  ) : (
                    "Delete Agent"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AgentCreationModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
          />
        </div>
      </div>
    </MainLayout>
  );
};

export default AgentList;
