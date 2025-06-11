import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import { Users, MessageSquare, Clock, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { analyticsService } from "@/services/analyticsService";
import { useAuth } from "@/contexts/AuthContext";

interface AgentTrackTabProps {
  agent: any;
}

interface AgentAnalytics {
  leadsCollected: number;
  assistedCustomers: number;
  timeSaved: number;
  messages: number;
}

interface ConversationVolumeData {
  date: string;
  conversations: number;
  messages: number;
}

const AgentTrackTab: React.FC<AgentTrackTabProps> = ({ agent }) => {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const [analytics, setAnalytics] = useState<AgentAnalytics>({
    leadsCollected: 0,
    assistedCustomers: 0,
    timeSaved: 0,
    messages: 0,
  });
  const [chartData, setChartData] = useState<ConversationVolumeData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeFrame, setTimeFrame] = useState("30d");

  // Fetch agent-specific analytics
  useEffect(() => {
    const fetchAgentAnalytics = async () => {
      if (!agent?.id || !organization?.id) return;

      setIsLoading(true);
      try {
        // Fetch conversations count for this specific agent
        const { count: conversationsCount } = await supabase
          .from("conversations")
          .select("*", { count: "exact", head: true })
          .eq("agent_id", agent.id);

        // Fetch messages count for this specific agent
        const { data: messagesData } = await supabase
          .from("messages")
          .select("id")
          .in("conversation_id", 
            (await supabase
              .from("conversations")
              .select("id")
              .eq("agent_id", agent.id)
            ).data?.map(c => c.id) || []
          );

        // For now, we'll calculate basic metrics
        // In a real implementation, you'd have more sophisticated analytics
        const assistedCustomers = conversationsCount || 0;
        const messages = messagesData?.length || 0;
        const timeSaved = Math.round((messages * 2) / 60); // Rough estimate: 2 minutes saved per message
        const leadsCollected = Math.round(assistedCustomers * 0.3); // Rough estimate: 30% conversion

        setAnalytics({
          leadsCollected,
          assistedCustomers,
          timeSaved,
          messages,
        });

        // Fetch chart data for the last 30 days
        await fetchChartData();
      } catch (error) {
        console.error("Error fetching agent analytics:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgentAnalytics();
  }, [agent?.id, organization?.id, timeFrame]);

  const fetchChartData = async () => {
    if (!agent?.id) return;

    try {
      // Generate data for the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: conversationsData } = await supabase
        .from("conversations")
        .select("created_at")
        .eq("agent_id", agent.id)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .order("created_at", { ascending: true });

      // Group conversations by date
      const groupedData = conversationsData?.reduce((acc, conv) => {
        const date = new Date(conv.created_at).toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      // Generate chart data for all 30 days (including days with 0 conversations)
      const chartData: ConversationVolumeData[] = [];
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        chartData.push({
          date: formattedDate,
          conversations: groupedData[dateStr] || 0,
          messages: (groupedData[dateStr] || 0) * 3, // Rough estimate: 3 messages per conversation
        });
      }

      setChartData(chartData);
    } catch (error) {
      console.error("Error fetching chart data:", error);
    }
  };

  const handleViewConversations = () => {
    navigate(`/inbox?agent=${agent.id}`);
  };

  const chartConfig = {
    conversations: {
      label: "Conversations",
      color: "#8aa3d9",
    },
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#8aa3d9] mx-auto mb-4"></div>
          <p className="text-gray-500">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Analytics</h1>
            <p className="text-gray-600">Track the performance of your AI agent</p>
          </div>
          <Button onClick={handleViewConversations} className="bg-[#8aa3d9] hover:bg-[#7892d1]">
            View conversations
          </Button>
        </div>

        {/* Stat Cards Row */}
        <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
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

        {/* Conversations Volume Chart */}
        <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="h-5 w-5 text-[#8aa3d9]" />
              <h3 className="text-lg font-semibold text-gray-900">Conversations Volume</h3>
            </div>
            <div className="h-80">
              <ChartContainer config={chartConfig}>
                <LineChart data={chartData}>
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ChartTooltip 
                    content={<ChartTooltipContent />}
                  />
                  <Line
                    type="monotone"
                    dataKey="conversations"
                    stroke="#8aa3d9"
                    strokeWidth={3}
                    dot={{ fill: "#8aa3d9", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: "#8aa3d9" }}
                  />
                </LineChart>
              </ChartContainer>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AgentTrackTab; 