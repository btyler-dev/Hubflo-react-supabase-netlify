import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, Clock, MessageSquare, Users, PieChart, ArrowUpRight, TrendingUp, CheckCircle, User } from "lucide-react";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";
import AgentCreationModal from "@/components/agent/AgentCreationModal";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { fetchAgents } from "@/services/templateService";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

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
  resolvedConversations: number;
  timeSaved: number;
  messagesVolume: number;
  dailyLeads: number[];
  dailyResolved: number[];
  dailyMessages: number[];
  dailyTimeSaved: number[];
}

interface ConversationChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    tension: number;
  }>;
}

// Define a persona type to match the supabase table
interface Persona {
  id: string;
  avatar_image_url: string | null;
  avatar_name: string | null;
  internal_description: string | null;
  type: string | null; 
  catch_phrase: string | null;
  client_facing_description: string | null;
  organization_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// Define a more general conversation type to match what Supabase returns
interface Conversation {
  id: string;
  state: string; // Could be 'open' or 'completed', we'll check in code
  created_at: string;
  user_id: string;
}

const Home = () => {
  const { user, userProfile, organization } = useAuth();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activeAgents, setActiveAgents] = useState<Agent[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);
  const [isLoadingPersonas, setIsLoadingPersonas] = useState(true);
  const [isAgentCreationModalOpen, setIsAgentCreationModalOpen] = useState(false);
  const [conversationCounts, setConversationCounts] = useState<Record<string, number>>({});
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    leadsCollected: 0,
    resolvedConversations: 0,
    timeSaved: 0,
    messagesVolume: 0,
    dailyLeads: [],
    dailyResolved: [],
    dailyMessages: [],
    dailyTimeSaved: []
  });
  const [timeFrame, setTimeFrame] = useState("30d");
  const [conversationData, setConversationData] = useState<ConversationChartData>({
    labels: [],
    datasets: []
  });

  // Get first name from userProfile
  const firstName = userProfile?.full_name?.split(' ')[0] || 'there';

  // Fetch agents with conversation counts
  useEffect(() => {
    const fetchAgentData = async () => {
      setIsLoadingAgents(true);
      if (!user || !organization) return;

      try {
        // Use fetchAgents from templateService to get agents with conversation counts
        const { data, conversationCounts, error } = await fetchAgents(organization.id, {
          includeConversationCounts: true
        });

        if (error) throw error;
        
        // Set all agents
        setAgents(data as Agent[]);
        
        // Set active agents only
        const typedData = (data || []) as any[];
        const active = typedData.filter(agent => agent.is_active === true) as Agent[];
        setActiveAgents(active);
        
        // Set conversation counts
        setConversationCounts(conversationCounts || {});
      } catch (error) {
        console.error("Error fetching agents:", error);
      } finally {
        setIsLoadingAgents(false);
      }
    };

    fetchAgentData();
  }, [user, organization]);

  // Fetch personas
  useEffect(() => {
    const fetchPersonas = async () => {
      try {
        setIsLoadingPersonas(true);
        // Use direct any type casting to bypass type checking for the personas table
        const result = await (supabase as any)
          .from('personas')
          .select('*');
        const { data, error } = result;
        
        if (error) throw error;
        // Cast the data to our Persona type
        setPersonas(data || []);
      } catch (error) {
        console.error("Error fetching personas:", error);
      } finally {
        setIsLoadingPersonas(false);
      }
    };

    fetchPersonas();
  }, []);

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
          .in("conversation_id", conversations.map(c => c.id))
          .gte("created_at", filterDate.toISOString());
        
        const messagesCount = msgResult.count || 0;
        const msgError = msgResult.error;

        if (msgError) throw msgError;

        // Process conversation data for chart
        // @ts-ignore - Avoiding deep type instantiation error
        const conversationsByDate = conversations.reduce((acc, conv) => {
          const date = new Date(conv.created_at).toLocaleDateString();
          if (!acc[date]) {
            acc[date] = { total: 0, resolved: 0, messages: 0 };
          }
          acc[date].total++;
          // Check for completed conversations
          if (conv.state === "completed") {
            acc[date].resolved++;
          }
          return acc;
        }, {} as Record<string, { total: number; resolved: number; messages: number }>);

        // Convert to arrays for chart
        const sortedDates = Object.keys(conversationsByDate).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        
        // For small trend charts, we'll use the last 7 days
        const last7Days = sortedDates.slice(-7);
        const dailyLeads = last7Days.map(date => conversationsByDate[date].total);
        const dailyResolved = last7Days.map(date => conversationsByDate[date].resolved);
        
        // Create dummy data for messages per day
        const dailyMessages = last7Days.map(() => Math.floor(Math.random() * 20) + 5);
        
        // Calculate time saved daily (10 min per resolved conversation)
        const dailyTimeSaved = dailyResolved.map(count => count * 10 / 60);
        
        const chartData = {
          labels: sortedDates,
          datasets: [
            {
              label: 'Total Conversations',
              data: sortedDates.map(date => conversationsByDate[date].total),
              borderColor: 'rgb(53, 162, 235)',
              backgroundColor: 'rgba(53, 162, 235, 0.5)',
              tension: 0.3
            },
            {
              label: 'Resolved Conversations',
              data: sortedDates.map(date => conversationsByDate[date].resolved),
              borderColor: 'rgb(75, 192, 192)',
              backgroundColor: 'rgba(75, 192, 192, 0.5)',
              tension: 0.3
            }
          ]
        };

        setConversationData(chartData);

        // Calculate analytics
        const leadsCollected = conversations.length;
        const resolvedConversations = conversations.filter(c => c.state === "completed").length;
        
        // Estimate time saved (assume each conversation saves 10 minutes)
        const timeSavedMinutes = resolvedConversations * 10;
        const timeSavedHours = Math.floor(timeSavedMinutes / 60);
        
        setAnalytics({
          leadsCollected,
          resolvedConversations,
          timeSaved: timeSavedHours,
          messagesVolume: messagesCount || 0,
          dailyLeads,
          dailyResolved,
          dailyMessages,
          dailyTimeSaved
        });

      } catch (error) {
        console.error("Error fetching analytics:", error);
      }
    };

    fetchAnalytics();
  }, [user, timeFrame]);

  // Function to get a random color for agent cards
  const getRandomColor = (id: string): string => {
    const colors = [
      "from-blue-500 to-blue-700", 
      "from-purple-500 to-purple-700", 
      "from-pink-500 to-pink-700", 
      "from-green-500 to-green-700", 
      "from-amber-400 to-amber-600", 
      "from-cyan-500 to-cyan-700", 
      "from-indigo-500 to-indigo-700", 
      "from-rose-500 to-rose-700"
    ];
    
    // Generate a consistent index based on the id string
    const index = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    return `bg-gradient-to-t ${colors[index]}`;
  };

  // Function to get initials
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Function to get background color based on persona type
  const getPersonaColor = (persona: Persona) => {
    const colors: Record<string, string> = {
      'Lead Generator': 'from-amber-400 to-[#ecb22d]',
      'Lead Qualifier': 'from-orange-400 to-orange-600',
      'Workflow Manager': 'from-blue-500 to-blue-700',
      'Customer Support': 'from-sky-400 to-sky-600',
      'Intake Specialist': 'from-indigo-400 to-indigo-600',
      'Offboarding Specialist': 'from-fuchsia-400 to-fuchsia-600',
      'Copywriter': 'from-emerald-400 to-emerald-600',
      'Business Development': 'from-cyan-400 to-cyan-600',
      'Data Analyst': 'from-amber-400 to-amber-600',
      'eCommerce': 'from-red-400 to-red-600',
      'Sales Manager': 'from-purple-400 to-purple-600',
    };
    
    const typeColor = persona.type && colors[persona.type] 
      ? colors[persona.type] 
      : 'from-blue-400 to-blue-600';
      
    return `bg-gradient-to-t ${typeColor}`;
  };

  // Function to handle opening the agent creation modal
  const openAgentCreationModal = () => {
    setIsAgentCreationModalOpen(true);
  };

  // Mini-chart options without axes or legends
  const miniChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: false,
      },
    },
    scales: {
      x: {
        display: false,
      },
      y: {
        display: false,
      },
    },
    elements: {
      point: {
        radius: 0,
      },
      line: {
        borderWidth: 2,
      },
    },
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        {/* Welcome Header with Stats inside */}
        <div className="mb-20 relative w-full">
          <div className="bg-gradient-to-t from-amber-100 via-amber-50 to-white p-8 md:p-12 pt-16 rounded-2xl relative overflow-hidden w-full">
            <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-20 blur-2xl"></div>
            <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-20 blur-2xl"></div>
            
            <div className="relative z-10 flex flex-col items-center text-center">              
              <h1 className="text-3xl md:text-5xl font-bold mb-8 tracking-tight">
                Welcome to your{' '}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-amber-500">
                  team HQ
                </span>
              </h1>
              
              <Button 
                onClick={openAgentCreationModal}
                size="lg" 
                className="mb-12 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-500 hover:to-amber-600 text-white border-0"
              >
                <span className="text-lg">
                  Hire a new AI employee
                </span>
              </Button>
              
              {/* Tabs and Tab Filters all in one Tabs component */}
              <Tabs defaultValue="30d" onValueChange={setTimeFrame}>
                <div className="mt-6 flex justify-start items-center mb-16">
                  <TabsList className="bg-white bg-opacity-60 relative z-30">
                    <TabsTrigger value="30d">Last 30D</TabsTrigger>
                    <TabsTrigger value="all">All</TabsTrigger>
                  </TabsList>
                </div>
              
                {/* Stat Cards - positioned to overlap but not hide filters */}
                <div className="relative -mt-[4%] z-20">
                  <TabsContent value="30d" className="space-y-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {/* Leads collected */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="h-4 w-4 text-blue-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Leads collected</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-blue-500">{analytics.leadsCollected}</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyLeads.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyLeads,
                                      borderColor: 'rgb(59, 130, 246)',
                                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Resolved conversations */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Resolved conversations</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-green-500">{analytics.resolvedConversations}</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyResolved.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyResolved,
                                      borderColor: 'rgb(34, 197, 94)',
                                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Time saved */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Clock className="h-4 w-4 text-amber-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Time saved</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-amber-500">{analytics.timeSaved}h</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyTimeSaved.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyTimeSaved,
                                      borderColor: 'rgb(245, 158, 11)',
                                      backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Messages volume */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <MessageSquare className="h-4 w-4 text-purple-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Messages volume</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-purple-500">{analytics.messagesVolume}</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyMessages.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyMessages,
                                      borderColor: 'rgb(168, 85, 247)',
                                      backgroundColor: 'rgba(168, 85, 247, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="all" className="space-y-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {/* Leads collected */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="h-4 w-4 text-blue-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Leads collected</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-blue-500">{analytics.leadsCollected}</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyLeads.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyLeads,
                                      borderColor: 'rgb(59, 130, 246)',
                                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                          <div className="mt-1 text-xs flex items-center text-blue-500">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            <span>Total collected</span>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Resolved conversations */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Resolved conversations</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-green-500">{analytics.resolvedConversations}</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyResolved.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyResolved,
                                      borderColor: 'rgb(34, 197, 94)',
                                      backgroundColor: 'rgba(34, 197, 94, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                          <div className="mt-1 text-xs flex items-center text-green-500">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            <span>Success rate: {Math.floor((analytics.resolvedConversations / analytics.leadsCollected) * 100) || 0}%</span>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Time saved */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Clock className="h-4 w-4 text-amber-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Time saved</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-amber-500">{analytics.timeSaved}h</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyTimeSaved.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyTimeSaved,
                                      borderColor: 'rgb(245, 158, 11)',
                                      backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                          <div className="mt-1 text-xs flex items-center text-amber-500">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            <span>≈ {Math.floor(analytics.timeSaved / 8)} work days</span>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Messages volume */}
                      <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-1">
                            <MessageSquare className="h-4 w-4 text-purple-500" />
                            <p className="text-sm font-medium text-gray-600" style={{ fontSize: '14px' }}>Messages volume</p>
                          </div>
                          <div className="flex justify-between items-end">
                            <p className="text-2xl font-bold text-purple-500">{analytics.messagesVolume}</p>
                            <div className="h-8 w-16 flex items-center">
                              <Line
                                data={{
                                  labels: Array(analytics.dailyMessages.length).fill(''),
                                  datasets: [
                                    {
                                      data: analytics.dailyMessages,
                                      borderColor: 'rgb(168, 85, 247)',
                                      backgroundColor: 'rgba(168, 85, 247, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                    },
                                  ],
                                }}
                                options={miniChartOptions}
                              />
                            </div>
                          </div>
                          <div className="mt-1 text-xs flex items-center text-purple-500">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            <span>Avg: {Math.round(analytics.messagesVolume / (analytics.leadsCollected || 1))} per lead</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </div>
        </div>

        {/* My Agents Section - Only show active agents with carousel */}
        <div className="mb-16">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">My active agents</h2>
            {activeAgents.length > 0 && (
              <Button 
                variant="outline" 
                onClick={() => navigate("/agents")}
                className="text-sm"
              >
                View all
              </Button>
            )}
          </div>
          
          {isLoadingAgents ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="animate-pulse h-64 bg-muted"></Card>
              ))}
            </div>
          ) : activeAgents.length === 0 ? (
            <Card>
              <CardContent className="py-12">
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
            <div className="relative mx-4">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
                <CarouselContent>
                  {activeAgents.map((agent) => (
                    <CarouselItem key={agent.id} className="basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/5 pl-4">
                      <Card className={`h-[340px] overflow-hidden border-0 shadow-md hover:shadow-xl hover:scale-105 hover:brightness-105 transition-all duration-300 ${getRandomColor(agent.id)}`}>
                        <CardContent className="p-6 flex flex-col h-full relative">
                          {/* Subtle gradient overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-70 z-0"></div>
                          
                          <div className="flex flex-col items-center text-center mb-4 relative z-10">
                            <div className="w-24 h-24 rounded-full border-4 border-white/90 shadow-lg overflow-hidden bg-white/10 mb-3">
                              {agent.avatar_url ? (
                                <img 
                                  src={agent.avatar_url} 
                                  alt={agent.title} 
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-slate-400/40">
                                  <User className="h-12 w-12 text-white" />
                                </div>
                              )}
                            </div>
                            
                            <CardTitle className="text-xl mb-1 line-clamp-1 text-white">{agent.title}</CardTitle>
                            <CardDescription className="text-sm line-clamp-1 text-white/80">{agent.agent_name || "Assistant"}</CardDescription>
                            
                            <div className="mt-2 text-sm px-3 py-1 rounded-full bg-white/90 text-gray-800 flex items-center gap-1">
                              <MessageSquare className="h-3.5 w-3.5" />
                              <span>{conversationCounts[agent.id] || 0}</span>
                            </div>
                          </div>
                          
                          {/* Manage button */}
                          <div className="mt-auto mb-4 px-5 text-center relative z-10">
                            <Button 
                              variant="secondary" 
                              className="w-full bg-white/90 hover:bg-white text-gray-800"
                              onClick={() => navigate(`/agents/${agent.id}`)}
                            >
                              Manage
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                {activeAgents.length > 5 && (
                  <>
                    <CarouselPrevious className="absolute left-0 top-1/2 bg-white hover:bg-white/90" />
                    <CarouselNext className="absolute right-0 top-1/2 bg-white hover:bg-white/90" />
                  </>
                )}
              </Carousel>
            </div>
          )}
        </div>

        {/* Your next hire section - with carousel */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Your next hire</h2>
            <Button 
              variant="outline" 
              onClick={openAgentCreationModal}
              className="text-sm"
            >
              View all personas
            </Button>
          </div>
          
          {isLoadingPersonas ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="animate-pulse h-64 bg-muted"></Card>
              ))}
            </div>
          ) : personas.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <EmptyState
                  icon={Users}
                  title="No personas available"
                  description="We couldn't find any personas to display."
                  action={
                    <Button onClick={openAgentCreationModal}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Custom Agent
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          ) : (
            <div className="relative mx-4">
              <Carousel
                opts={{
                  align: "start",
                  loop: false,
                }}
                className="w-full"
              >
                <CarouselContent>
                  {personas.map((persona) => (
                    <CarouselItem key={persona.id} className="basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/5 pl-4">
                      <div 
                        className={`flex-shrink-0 h-[340px] rounded-xl shadow-md transition-all duration-300 cursor-pointer focus:outline-none hover:shadow-xl hover:scale-105 hover:brightness-105 hover:rotate-1 ${getPersonaColor(persona)}`}
                        onClick={openAgentCreationModal}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            openAgentCreationModal();
                            e.preventDefault();
                          }
                        }}
                      >
                        <div className="flex flex-col h-full relative overflow-hidden">
                          {/* Subtle gradient overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-70 z-0"></div>
                          
                          {/* Avatar image at the top */}
                          <div className="flex justify-center items-center pt-6 pb-3 relative z-10">
                            {persona.avatar_image_url ? (
                              <div className="w-24 h-24 rounded-full border-4 border-white/90 shadow-lg overflow-hidden bg-white/10">
                                <img 
                                  src={persona.avatar_image_url} 
                                  alt={persona.avatar_name || "Persona"} 
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-white text-3xl font-bold border-4 border-white/90 shadow-lg">
                                {persona.avatar_name?.substring(0, 2).toUpperCase() || "P"}
                              </div>
                            )}
                          </div>
                          
                          {/* Card content below the avatar */}
                          <div className="px-5 text-white z-10 text-center mt-2">
                            <h3 className="text-xl font-bold drop-shadow-sm mb-1">{persona.avatar_name}</h3>
                            <p className="text-white/90 drop-shadow-sm text-sm mb-2">{persona.type}</p>
                            <p className="text-white/80 text-xs italic line-clamp-3">"{persona.catch_phrase}"</p>
                          </div>

                          {/* Hire button at bottom */}
                          <div className="mt-auto mb-4 px-5 text-center relative z-10">
                            <Button 
                              variant="secondary" 
                              className="w-full bg-white/90 hover:bg-white text-gray-800"
                              onClick={(e) => {
                                e.stopPropagation();
                                openAgentCreationModal();
                              }}
                            >
                              Hire Now
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                {personas.length > 5 && (
                  <>
                    <CarouselPrevious className="absolute left-0 top-1/2 bg-white hover:bg-white/90" />
                    <CarouselNext className="absolute right-0 top-1/2 bg-white hover:bg-white/90" />
                  </>
                )}
              </Carousel>
            </div>
          )}
        </div>

        {/* Agent Creation Modal */}
        <AgentCreationModal 
          isOpen={isAgentCreationModalOpen} 
          onClose={() => setIsAgentCreationModalOpen(false)} 
        />
      </div>
    </MainLayout>
  );
};

export default Home; 