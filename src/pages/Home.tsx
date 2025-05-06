import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Plus, Clock, MessageSquare, Users, PieChart, ArrowUpRight, Building, CheckCircle } from "lucide-react";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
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
  Legend,
  Filler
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
}

interface ConversationChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    tension: number;
    fill?: boolean;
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
    messagesVolume: 0
  });
  const [timeFrame, setTimeFrame] = useState("30d");
  const [conversationData, setConversationData] = useState<Record<string, ConversationChartData>>({
    leads: { labels: [], datasets: [] },
    resolved: { labels: [], datasets: [] },
    messages: { labels: [], datasets: [] },
    time: { labels: [], datasets: [] },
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
          .select("id, created_at", { count: "exact" })
          .in("conversation_id", conversations.map(c => c.id))
          .gte("created_at", filterDate.toISOString());
        
        const messages = msgResult.data || [];
        const messagesCount = msgResult.count || 0;
        const msgError = msgResult.error;

        if (msgError) throw msgError;

        // Process conversation data for chart
        // @ts-ignore - Avoiding deep type instantiation error
        const conversationsByDate = conversations.reduce((acc, conv) => {
          const date = new Date(conv.created_at).toLocaleDateString();
          if (!acc[date]) {
            acc[date] = { total: 0, resolved: 0 };
          }
          acc[date].total++;
          // Check for completed conversations
          if (conv.state === "completed") {
            acc[date].resolved++;
          }
          return acc;
        }, {} as Record<string, { total: number; resolved: number }>);

        // Process messages data for chart
        // @ts-ignore - Avoid TypeScript deep instantiation error
        const messagesByDate = messages.reduce((acc, msg) => {
          const date = new Date(msg.created_at).toLocaleDateString();
          if (!acc[date]) {
            acc[date] = 0;
          }
          acc[date]++;
          return acc;
        }, {} as Record<string, number>);

        // Convert to arrays for charts
        const sortedDates = Object.keys(conversationsByDate).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        
        // Create small datasets for each card
        const leadChartData: ConversationChartData = {
          labels: sortedDates,
          datasets: [
            {
              label: 'Leads',
              data: sortedDates.map(date => conversationsByDate[date].total),
              borderColor: 'rgb(53, 162, 235)',
              backgroundColor: 'rgba(53, 162, 235, 0.1)',
              tension: 0.3,
              fill: true
            }
          ]
        };

        const resolvedChartData: ConversationChartData = {
          labels: sortedDates,
          datasets: [
            {
              label: 'Resolved',
              data: sortedDates.map(date => conversationsByDate[date].resolved),
              borderColor: 'rgb(75, 192, 192)',
              backgroundColor: 'rgba(75, 192, 192, 0.1)',
              tension: 0.3,
              fill: true
            }
          ]
        };

        const messagesChartData: ConversationChartData = {
          labels: sortedDates,
          datasets: [
            {
              label: 'Messages',
              data: sortedDates.map(date => messagesByDate[date] || 0),
              borderColor: 'rgb(255, 159, 64)',
              backgroundColor: 'rgba(255, 159, 64, 0.1)',
              tension: 0.3,
              fill: true
            }
          ]
        };

        // Time saved chart (simplified calculation)
        const timeChartData: ConversationChartData = {
          labels: sortedDates,
          datasets: [
            {
              label: 'Time Saved',
              data: sortedDates.map(date => conversationsByDate[date].resolved * 10 / 60), // 10 minutes per resolution converted to hours
              borderColor: 'rgb(153, 102, 255)',
              backgroundColor: 'rgba(153, 102, 255, 0.1)',
              tension: 0.3,
              fill: true
            }
          ]
        };

        setConversationData({
          leads: leadChartData,
          resolved: resolvedChartData,
          messages: messagesChartData,
          time: timeChartData
        });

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
          messagesVolume: messagesCount || 0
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

  const miniChartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      x: {
        display: false,
      },
      y: {
        display: false,
      }
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: false,
      }
    },
    elements: {
      point: {
        radius: 0,
      },
      line: {
        borderWidth: 2,
      }
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        {/* Welcome Header */}
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold">
            Welcome to your team's HQ{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-amber-500">
              {firstName}
            </span>
            <span className="inline-block ml-1 animate-wave origin-bottom-right">👋</span>
          </h1>
        </div>

        {/* Hire New Team Member Button */}
        <div className="mb-10 flex justify-center">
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
        <div className="mb-12">
          <Tabs defaultValue="30d" onValueChange={setTimeFrame}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Monitoring</h2>
              <TabsList>
                <TabsTrigger value="30d">Last 30D</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="30d" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* FINANCE SECTION */}
                <div>
                  <h3 className="text-lg font-semibold mb-3 text-gray-500">FINANCE</h3>
                  <Card className="border">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="h-5 w-5 text-blue-500" />
                            <h4 className="text-sm font-medium text-gray-600">Leads collected ({analytics.leadsCollected})</h4>
                          </div>
                          <p className="text-2xl font-bold text-blue-500 mb-2">${analytics.leadsCollected * 10}</p>
                          <p className="text-xs text-gray-500">Remaining ({analytics.leadsCollected + 5}) → ${(analytics.leadsCollected + 5) * 10}</p>
                        </div>
                        <div className="w-20 h-16">
                          {conversationData.leads.labels.length > 0 && (
                            <Line 
                              data={conversationData.leads} 
                              options={miniChartOptions}
                            />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="border mt-4">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Building className="h-5 w-5 text-amber-500" />
                            <h4 className="text-sm font-medium text-gray-600">Completed projects</h4>
                          </div>
                          <p className="text-2xl font-bold text-amber-500 mb-2">{analytics.resolvedConversations}</p>
                          <p className="text-xs text-gray-500">Active projects ({analytics.leadsCollected - analytics.resolvedConversations})</p>
                        </div>
                        <div className="w-20 h-16">
                          {conversationData.resolved.labels.length > 0 && (
                            <Line 
                              data={conversationData.resolved} 
                              options={miniChartOptions}
                            />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* NEW BUSINESS SECTION */}
                <div>
                  <h3 className="text-lg font-semibold mb-3 text-gray-500">NEW BUSINESS</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Card className="border col-span-3 sm:col-span-1">
                      <CardContent className="p-6">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <CheckCircle className="h-5 w-5 text-purple-500" />
                            <h4 className="text-sm font-medium text-gray-600">Accepted proposals (1)</h4>
                          </div>
                          <p className="text-xl font-bold text-purple-500 mb-2">$1,788.75</p>
                          <p className="text-xs text-gray-500">Remaining (2) → $3,824.75</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border col-span-3 sm:col-span-1">
                      <CardContent className="p-6">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <PieChart className="h-5 w-5 text-green-500" />
                            <h4 className="text-sm font-medium text-gray-600">New projects (3)</h4>
                          </div>
                          <p className="text-xl font-bold text-green-500 mb-2">$2,036</p>
                          <p className="text-xs text-gray-500">Completed (0) → $0</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border col-span-3 sm:col-span-1">
                      <CardContent className="p-6">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="h-5 w-5 text-indigo-500" />
                            <h4 className="text-sm font-medium text-gray-600">New contacts</h4>
                          </div>
                          <p className="text-xl font-bold text-indigo-500 mb-2">1</p>
                          <p className="text-xs text-gray-500">Including clients (1)</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* WORK SECTION */}
                  <h3 className="text-lg font-semibold mb-3 mt-4 text-gray-500">WORK</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card className="border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <CheckCircle className="h-5 w-5 text-blue-500" />
                              <h4 className="text-sm font-medium text-gray-600">Completed tasks</h4>
                            </div>
                            <p className="text-2xl font-bold text-blue-500 mb-2">{analytics.resolvedConversations}</p>
                            <p className="text-xs text-gray-500">Remaining (4)</p>
                          </div>
                          <div className="w-20 h-16">
                            {conversationData.resolved.labels.length > 0 && (
                              <Line 
                                data={conversationData.resolved} 
                                options={miniChartOptions}
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Clock className="h-5 w-5 text-violet-500" />
                              <h4 className="text-sm font-medium text-gray-600">Time worked</h4>
                            </div>
                            <p className="text-2xl font-bold text-violet-500 mb-2">{analytics.timeSaved}h</p>
                            <p className="text-xs text-gray-500">Billable ({analytics.timeSaved}h) → $0</p>
                          </div>
                          <div className="w-20 h-16">
                            {conversationData.time.labels.length > 0 && (
                              <Line 
                                data={conversationData.time} 
                                options={miniChartOptions}
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="all" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* FINANCE SECTION */}
                <div>
                  <h3 className="text-lg font-semibold mb-3 text-gray-500">FINANCE</h3>
                  <Card className="border">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="h-5 w-5 text-blue-500" />
                            <h4 className="text-sm font-medium text-gray-600">Leads collected ({analytics.leadsCollected})</h4>
                          </div>
                          <p className="text-2xl font-bold text-blue-500 mb-2">${analytics.leadsCollected * 10}</p>
                          <p className="text-xs text-gray-500">Remaining ({analytics.leadsCollected + 5}) → ${(analytics.leadsCollected + 5) * 10}</p>
                        </div>
                        <div className="w-20 h-16">
                          {conversationData.leads.labels.length > 0 && (
                            <Line 
                              data={conversationData.leads} 
                              options={miniChartOptions}
                            />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="border mt-4">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Building className="h-5 w-5 text-amber-500" />
                            <h4 className="text-sm font-medium text-gray-600">Completed projects</h4>
                          </div>
                          <p className="text-2xl font-bold text-amber-500 mb-2">{analytics.resolvedConversations}</p>
                          <p className="text-xs text-gray-500">Active projects ({analytics.leadsCollected - analytics.resolvedConversations})</p>
                        </div>
                        <div className="w-20 h-16">
                          {conversationData.resolved.labels.length > 0 && (
                            <Line 
                              data={conversationData.resolved} 
                              options={miniChartOptions}
                            />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* NEW BUSINESS SECTION */}
                <div>
                  <h3 className="text-lg font-semibold mb-3 text-gray-500">NEW BUSINESS</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Card className="border col-span-3 sm:col-span-1">
                      <CardContent className="p-6">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <CheckCircle className="h-5 w-5 text-purple-500" />
                            <h4 className="text-sm font-medium text-gray-600">Accepted proposals (1)</h4>
                          </div>
                          <p className="text-xl font-bold text-purple-500 mb-2">$1,788.75</p>
                          <p className="text-xs text-gray-500">Remaining (2) → $3,824.75</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border col-span-3 sm:col-span-1">
                      <CardContent className="p-6">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <PieChart className="h-5 w-5 text-green-500" />
                            <h4 className="text-sm font-medium text-gray-600">New projects (3)</h4>
                          </div>
                          <p className="text-xl font-bold text-green-500 mb-2">$2,036</p>
                          <p className="text-xs text-gray-500">Completed (0) → $0</p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border col-span-3 sm:col-span-1">
                      <CardContent className="p-6">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <Users className="h-5 w-5 text-indigo-500" />
                            <h4 className="text-sm font-medium text-gray-600">New contacts</h4>
                          </div>
                          <p className="text-xl font-bold text-indigo-500 mb-2">1</p>
                          <p className="text-xs text-gray-500">Including clients (1)</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* WORK SECTION */}
                  <h3 className="text-lg font-semibold mb-3 mt-4 text-gray-500">WORK</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card className="border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <CheckCircle className="h-5 w-5 text-blue-500" />
                              <h4 className="text-sm font-medium text-gray-600">Completed tasks</h4>
                            </div>
                            <p className="text-2xl font-bold text-blue-500 mb-2">{analytics.resolvedConversations}</p>
                            <p className="text-xs text-gray-500">Remaining (4)</p>
                          </div>
                          <div className="w-20 h-16">
                            {conversationData.resolved.labels.length > 0 && (
                              <Line 
                                data={conversationData.resolved} 
                                options={miniChartOptions}
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Clock className="h-5 w-5 text-violet-500" />
                              <h4 className="text-sm font-medium text-gray-600">Time worked</h4>
                            </div>
                            <p className="text-2xl font-bold text-violet-500 mb-2">{analytics.timeSaved}h</p>
                            <p className="text-xs text-gray-500">Billable ({analytics.timeSaved}h) → $0</p>
                          </div>
                          <div className="w-20 h-16">
                            {conversationData.time.labels.length > 0 && (
                              <Line 
                                data={conversationData.time} 
                                options={miniChartOptions}
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* My Agents Section */}
        <div>
          <h2 className="text-2xl font-bold mb-6">My agents</h2>
          
          {isLoadingAgents ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="animate-pulse h-40 bg-muted"></Card>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {agents.map((agent) => (
                <Card 
                  key={agent.id}
                  className="hover:shadow-md transition-shadow duration-300 cursor-pointer"
                  onClick={() => navigate(`/agents/${agent.id}`)}
                >
                  <CardContent className="p-6">
                    <div className="flex flex-col items-center text-center">
                      <Avatar className="h-16 w-16 mb-4">
                        {agent.avatar_url ? (
                          <AvatarImage src={agent.avatar_url} />
                        ) : (
                          <AvatarFallback className={`${getRandomColor(agent.id)} text-white`}>
                            {getInitials(agent.title)}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      
                      <CardTitle className="text-lg mb-1">{agent.title}</CardTitle>
                      <CardDescription>{agent.agent_name || "Assistant"}</CardDescription>
                      
                      <div className={`mt-3 text-xs px-2 py-1 rounded-full ${agent.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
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