import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Plus,
  Clock,
  MessageSquare,
  Users,
  Copy,
  ExternalLink,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

import AgentCreationModal from "@/components/agent/AgentCreationModal";
import { fetchAgents } from "@/services/templateService";
import { getConsistentColor } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// Types for our analytics and agents
interface Agent {
  id: string;
  title: string;
  agent_name?: string;
  avatar_url?: string;
  is_active?: boolean;
}

interface AnalyticsData {
  leadsCollected: number;
  assistedCustomers: number;
  timeSaved: number;
  messages: number;
}

// Define a more general conversation type to match what Supabase returns
interface Conversation {
  id: string;
  state: string; // Could be 'open' or 'completed', we'll check in code
  created_at: string;
  user_id: string;
}

const Home = () => {
  const { user, organization, isLoading, isWaitingForOrganization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Simple redirect check for users who might need to be elsewhere
  useEffect(() => {
    const checkRedirect = async () => {
      if (isLoading || !user || !organization) return;

      // Check if user needs to complete onboarding
      const onboardingMeta = organization.onboarding_meta as {
        completed?: boolean;
      } | null;
      if (!onboardingMeta?.completed) {
        console.log("[Home] User needs to complete onboarding, redirecting...");
        navigate("/user-onboarding", { replace: true });
        return;
      }

      // Check subscription status for payment redirect
      if (
        organization.subscription_status &&
        !["active", "trialing"].includes(organization.subscription_status)
      ) {
        console.log(
          "[Home] User needs active subscription, redirecting to pricing...",
        );
        navigate("/pricing", { replace: true });
        return;
      }
    };

    checkRedirect();
  }, [user, organization, isLoading, navigate]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activeAgents, setActiveAgents] = useState<Agent[]>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);
  const [isAgentCreationModalOpen, setIsAgentCreationModalOpen] =
    useState(false);

  const [analytics, setAnalytics] = useState<AnalyticsData>({
    leadsCollected: 0,
    assistedCustomers: 0,
    timeSaved: 0,
    messages: 0,
  });
  const [timeFrame, setTimeFrame] = useState("30d");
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

  // Fetch agents with conversation counts
  useEffect(() => {
    const fetchAgentData = async () => {
      if (!user || !organization) return;

      // Only set loading if we don't already have agents data
      if (agents.length === 0) {
        setIsLoadingAgents(true);
      }

      try {
        // Use fetchAgents from templateService to get agents with conversation counts
        const { data, error } = await fetchAgents(organization.id, {
          includeConversationCounts: true,
        });

        if (error) throw error;

        // Set all agents
        setAgents(data as Agent[]);

        // Set active agents only
        const active = (data || []).filter(
          (agent: Agent & { is_active?: boolean }) => agent.is_active === true,
        ) as Agent[];
        setActiveAgents(active);

        // Fetch detailed stats for each active agent
        if (active && active.length > 0) {
          const statsPromises = active.map(async (agent: Agent) => {
            const stats = await fetchAgentStats(agent.id);
            return { agentId: agent.id, stats };
          });

          const statsResults = await Promise.all(statsPromises);
          const statsMap = statsResults.reduce(
            (acc, { agentId, stats }) => {
              acc[agentId] = stats;
              return acc;
            },
            {} as Record<
              string,
              { total: number; last30Days: number; last24Hours: number }
            >,
          );

          setAgentStats(statsMap);
        }
      } catch (error) {
        console.error("Error fetching agents:", error);
      } finally {
        setIsLoadingAgents(false);
      }
    };

    fetchAgentData();
  }, [agents.length, organization, user]); // Include all dependencies

  // Fetch analytics data
  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!user) return;

      try {
        // Get date for time frame filter
        const filterDate = new Date();
        if (timeFrame === "30d") {
          filterDate.setDate(filterDate.getDate() - 30);
        } else {
          // For "all" just set a really old date
          filterDate.setFullYear(2020);
        }

        // Get conversations that are linked to real users (not anonymous)
        const result = await supabase
          .from("conversations")
          .select("id, state, created_at, user_id")
          .not("user_id", "is", null)
          .gte("created_at", filterDate.toISOString());

        // Use type assertion to help TypeScript understand the data
        const conversations = (result.data || []) as Conversation[];
        const convError = result.error;

        if (convError) throw convError;

        // Get message count
        const msgResult = await supabase
          .from("messages")
          .select("id", { count: "exact" })
          .gte("created_at", filterDate.toISOString());

        const messageCount = msgResult.count || 0;

        // Calculate analytics
        const totalLeads = conversations.length;
        const assistedCustomers = conversations.filter(
          (c) => c.state === "completed" || c.state === "resolved",
        ).length;

        // Estimate time saved: assume each conversation saves 15 minutes on average
        const timeSaved = Math.round(((assistedCustomers * 15) / 60) * 10) / 10; // Convert to hours and round to 1 decimal

        setAnalytics({
          leadsCollected: totalLeads,
          assistedCustomers: assistedCustomers,
          timeSaved: timeSaved,
          messages: messageCount,
        });
      } catch (error) {
        console.error("Error fetching analytics:", error);
      }
    };

    fetchAnalytics();
  }, [user, timeFrame]);

  // Function to handle opening the agent creation modal
  const openAgentCreationModal = () => {
    setIsAgentCreationModalOpen(true);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleViewConversations = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    navigate(`/inbox?agent=${agentId}`);
  };

  const copyAgentLink = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    const url = `${window.location.origin}/chat/${agentId}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Link copied!",
      description: "Agent link has been copied to clipboard.",
    });
  };

  const openAgentChat = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    window.open(`/chat/${agentId}`, "_blank");
  };

  const handleNavigateToDetail = (id: string) => {
    navigate(`/agents/${id}`);
  };

  // Show loading screen if we're waiting for organization data after registration
  if (isWaitingForOrganization) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center p-6">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <div className="space-y-2">
            <p className="text-xl font-medium text-foreground">
              Setting up your organization...
            </p>
            <p className="text-sm text-muted-foreground">
              This should only take a moment
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show loading while checking
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <MainLayout>
      {/* Fixed PageHeader */}
      <PageHeader title="Home" />

      {/* Scrollable content area */}
      <div className="flex-1 overflow-auto">
        {/* Full width banner without any margins - moved outside container */}
        <div className="w-full">
          <div className="bg-gradient-to-t from-amber-100 via-amber-50 to-white p-12 flex flex-col justify-center items-center overflow-hidden relative">
            <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-20 blur-2xl"></div>
            <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-20 blur-2xl"></div>

            {/* WhatsApp-style Background Pattern Overlay */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundImage: `url(https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
                backgroundSize: "cover",
                backgroundPosition: "center center",
                backgroundRepeat: "no-repeat",
                opacity: 0.06, // Much more subtle
                zIndex: 1,
                pointerEvents: "none",
                filter: "sepia(0.3) saturate(0.8) hue-rotate(20deg)", // More subtle tinting
              }}
            />

            <div className="text-center relative z-10">
              <h1 className="text-[32px] font-bold mb-4 sm:mb-8 tracking-tight">
                Welcome to your{" "}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-amber-500">
                  team's HQ
                </span>
              </h1>

              <Button
                onClick={openAgentCreationModal}
                size="lg"
                className="bg-[rgb(6,5,32)] hover:bg-[rgb(6,5,32)]/90 text-white border-0"
              >
                <span className="text-base">Hire a new AI employee</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Content container for the rest of the page */}
        <div className="container mx-auto py-4 sm:py-8 px-2 sm:px-4 w-full max-w-[56rem]">
          {/* Stat Cards - Outside of welcome box */}
          <div className="mb-8 sm:mb-16">
            <Tabs defaultValue="30d" onValueChange={setTimeFrame}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Performance</h2>
                <TabsList className="bg-white bg-opacity-60">
                  <TabsTrigger value="30d">Last 30D</TabsTrigger>
                  <TabsTrigger value="all">All</TabsTrigger>
                </TabsList>
              </div>

              <div className="w-full">
                <TabsContent value="30d" className="space-y-0">
                  <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Leads collected */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-blue-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Leads collected
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-blue-500">
                          {analytics.leadsCollected}
                        </p>
                      </CardContent>
                    </Card>

                    {/* Assisted Customers */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-green-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Assisted Customers
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-green-500">
                          {analytics.assistedCustomers}
                        </p>
                      </CardContent>
                    </Card>

                    {/* Time Saved */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-amber-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Time Saved
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-amber-500">
                          {analytics.timeSaved}h
                        </p>
                      </CardContent>
                    </Card>

                    {/* Messages */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <MessageSquare className="h-4 w-4 text-purple-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Messages
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-purple-500">
                          {analytics.messages}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="all" className="space-y-0">
                  <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Leads collected */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-blue-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Leads collected
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-blue-500">
                          {analytics.leadsCollected}
                        </p>
                      </CardContent>
                    </Card>

                    {/* Assisted Customers */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-green-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Assisted Customers
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-green-500">
                          {analytics.assistedCustomers}
                        </p>
                      </CardContent>
                    </Card>

                    {/* Time Saved */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-amber-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Time Saved
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-amber-500">
                          {analytics.timeSaved}h
                        </p>
                      </CardContent>
                    </Card>

                    {/* Messages */}
                    <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <MessageSquare className="h-4 w-4 text-purple-500" />
                          <p className="text-sm font-medium text-gray-600">
                            Messages
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-purple-500">
                          {analytics.messages}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>

          {/* My Agents Section - Using new LinkedIn-style layout */}
          <div className="mb-8 sm:mb-16">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg sm:text-xl font-bold">My active agents</h2>
              {activeAgents.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => navigate("/agents")}
                  className="text-xs sm:text-sm"
                >
                  View all
                </Button>
              )}
            </div>

            {isLoadingAgents ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} className="h-64 border border-gray-200">
                    <div className="h-20 w-full bg-gray-100"></div>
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
            ) : activeAgents.length === 0 ? (
              <Card>
                <CardContent className="py-8 sm:py-12">
                  <EmptyState
                    icon={Users}
                    title="No active agents yet"
                    description="Create your first AI agent to automate customer interactions and provide valuable assistance."
                    action={
                      <Button onClick={openAgentCreationModal}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Agent
                      </Button>
                    }
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeAgents.map((agent) => {
                  const stats = agentStats[agent.id] || {
                    total: 0,
                    last30Days: 0,
                    last24Hours: 0,
                  };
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
                              onClick={(e) => copyAgentLink(e, agent.id)}
                              className="text-gray-600 hover:text-gray-800"
                              title="Copy agent link"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => openAgentChat(e, agent.id)}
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
          </div>

          {/* Agent Creation Modal */}
          <AgentCreationModal
            isOpen={isAgentCreationModalOpen}
            onClose={() => setIsAgentCreationModalOpen(false)}
          />
        </div>
      </div>
    </MainLayout>
  );
};

export default Home;
