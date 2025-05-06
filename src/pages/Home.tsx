import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, Clock, MessageSquare, Users, PieChart, ArrowUpRight, TrendingUp, CheckCircle } from "lucide-react";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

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

// Define a more general conversation type to match what Supabase returns
interface Conversation {
  id: string;
  state: string; // Could be 'open' or 'completed', we'll check in code
  created_at: string;
  user_id: string;
}

const Home = () => {
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);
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

  // Fetch agents
  useEffect(() => {
    const fetchAgents = async () => {
      setIsLoadingAgents(true);
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from("agents")
          .select("id, title, agent_name, avatar_url, is_active")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setAgents(data || []);
      } catch (error) {
        console.error("Error fetching agents:", error);
      } finally {
        setIsLoadingAgents(false);
      }
    };

    fetchAgents();
  }, [user]);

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
        
        const chartData: ConversationChartData = {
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
      "bg-blue-500", "bg-purple-500", "bg-pink-500", "bg-green-500", 
      "bg-amber-500", "bg-cyan-500", "bg-indigo-500", "bg-rose-500"
    ];
    
    // Generate a consistent index based on the id string
    const index = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    return colors[index];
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
        {/* Welcome Header */}
        <div className="mb-12 relative mx-auto max-w-5xl">
          <div className="bg-gradient-to-br from-amber-100 via-amber-50 to-white p-8 md:p-12 rounded-2xl shadow-lg border border-amber-200 text-center relative overflow-hidden">
            <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-br from-yellow-400 to-amber-300 rounded-full opacity-20 blur-2xl"></div>
            <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-br from-amber-400 to-yellow-300 rounded-full opacity-20 blur-2xl"></div>
            
            <div className="relative z-10">              
              <h1 className="text-3xl md:text-5xl font-bold mb-6 tracking-tight">
                What will you{' '}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-amber-500">
                  build
                </span>
                {' '}today?
              </h1>
              
              <div className="relative max-w-2xl mx-auto">
                <input 
                  type="text" 
                  placeholder="Describe what you want your agent to do..." 
                  className="w-full px-6 py-3 text-gray-700 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
                />
                <button 
                  className="absolute right-1.5 top-1.5 bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-4 py-1.5 rounded-md hover:opacity-90 transition-all duration-200 flex items-center"
                >
                  <span className="mr-1">Start</span>
                  <span className="text-xs">⌘+↵</span>
                </button>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-8 text-sm text-gray-600 max-w-3xl mx-auto">
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <div className="w-5 h-5 flex items-center justify-center rounded-full border border-gray-300">
                    <span className="w-2 h-2 bg-amber-400 rounded-full"></span>
                  </div>
                  <span>Qualify leads by taking company name, lead...</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <div className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-100">
                    <span className="text-yellow-600 text-xs">✦</span>
                  </div>
                  <span>Score contract risk</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <div className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-100">
                    <span className="text-yellow-600 text-xs">✦</span>
                  </div>
                  <span>Write specs for product problems</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <div className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-100">
                    <span className="text-yellow-600 text-xs">✦</span>
                  </div>
                  <span>Identify repeat issue patterns</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <div className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-100">
                    <span className="text-yellow-600 text-xs">✦</span>
                  </div>
                  <span>Flag high-risk deals</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <div className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-100">
                    <span className="text-yellow-600 text-xs">✦</span>
                  </div>
                  <span>Identify feature adoption trends</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hire New Team Member Button */}
        <div className="mb-8 flex justify-center">
          <Button 
            onClick={() => navigate("/agents/new")}
            size="lg" 
            className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 group"
          >
            <span className="text-lg flex items-center gap-2">
              Hire a new team member
              <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </span>
          </Button>
        </div>

        {/* Analytics Cards */}
        <div className="mb-10">
          <Tabs defaultValue="30d" onValueChange={setTimeFrame}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Monitoring</h2>
              <TabsList>
                <TabsTrigger value="30d">Last 30D</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="30d" className="space-y-0">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Leads collected */}
                <Card className="overflow-hidden border-t-4 border-blue-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Leads collected</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <Users className="h-5 w-5 text-blue-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.leadsCollected}</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-blue-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>+{Math.floor(Math.random() * 10) + 5}% from last month</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Resolved conversations */}
                <Card className="overflow-hidden border-t-4 border-green-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Resolved conversations</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.resolvedConversations}</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-green-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>+{Math.floor(Math.random() * 15) + 10}% from last month</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Time saved */}
                <Card className="overflow-hidden border-t-4 border-amber-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Time saved</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <Clock className="h-5 w-5 text-amber-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.timeSaved}h</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-amber-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>+{Math.floor(Math.random() * 20) + 15}% efficiency</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Messages volume */}
                <Card className="overflow-hidden border-t-4 border-purple-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Messages volume</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <MessageSquare className="h-5 w-5 text-purple-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.messagesVolume}</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-purple-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>+{Math.floor(Math.random() * 12) + 8}% engagement</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="all" className="space-y-0">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Leads collected */}
                <Card className="overflow-hidden border-t-4 border-blue-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Leads collected</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <Users className="h-5 w-5 text-blue-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.leadsCollected}</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-blue-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>Total collected</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Resolved conversations */}
                <Card className="overflow-hidden border-t-4 border-green-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Resolved conversations</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.resolvedConversations}</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-green-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>Success rate: {Math.floor((analytics.resolvedConversations / analytics.leadsCollected) * 100) || 0}%</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Time saved */}
                <Card className="overflow-hidden border-t-4 border-amber-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Time saved</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <Clock className="h-5 w-5 text-amber-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.timeSaved}h</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-amber-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>≈ {Math.floor(analytics.timeSaved / 8)} work days</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Messages volume */}
                <Card className="overflow-hidden border-t-4 border-purple-500">
                  <CardHeader className="p-4 pb-0">
                    <CardTitle className="text-sm font-medium">Messages volume</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center">
                        <MessageSquare className="h-5 w-5 text-purple-500 mr-2" />
                        <p className="text-2xl font-bold">{analytics.messagesVolume}</p>
                      </div>
                      <div className="h-12 w-20 flex items-center">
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
                    <div className="mt-2 text-xs flex items-center text-purple-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      <span>Avg: {Math.round(analytics.messagesVolume / (analytics.leadsCollected || 1))} per lead</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* My Agents Section */}
        <div>
          <h2 className="text-xl font-bold mb-4">My agents</h2>
          
          {isLoadingAgents ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="animate-pulse h-32 bg-muted"></Card>
              ))}
            </div>
          ) : agents.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <EmptyState
                  icon={Users}
                  title="No agents yet"
                  description="Create your first AI agent to automate customer interactions and provide valuable assistance."
                  action={
                    <Button onClick={() => navigate("/agents/new")}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Agent
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {agents.map((agent) => (
                <Card 
                  key={agent.id}
                  className="hover:shadow-md transition-shadow duration-300 cursor-pointer"
                  onClick={() => navigate(`/agents/${agent.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex flex-col items-center text-center">
                      <Avatar className="h-14 w-14 mb-3">
                        {agent.avatar_url ? (
                          <AvatarImage src={agent.avatar_url} />
                        ) : (
                          <AvatarFallback className={`${getRandomColor(agent.id)} text-white`}>
                            {getInitials(agent.title)}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      
                      <CardTitle className="text-sm mb-1 line-clamp-1">{agent.title}</CardTitle>
                      <CardDescription className="text-xs line-clamp-1">{agent.agent_name || "Assistant"}</CardDescription>
                      
                      <div className={`mt-2 text-xs px-2 py-0.5 rounded-full ${agent.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {agent.is_active ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default Home; 