import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from "recharts";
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
          <StatCard
            icon={Users}
            iconColor="text-blue-500"
            label="Leads collected"
            value={analytics.leadsCollected}
          />
          <StatCard
            icon={Users}
            iconColor="text-green-500"
            label="Assisted Customers"
            value={analytics.assistedCustomers}
          />
          <StatCard
            icon={Clock}
            iconColor="text-amber-500"
            label="Time Saved"
            value={`${analytics.timeSaved}h`}
          />
          <StatCard
            icon={MessageSquare}
            iconColor="text-purple-500"
            label="Messages"
            value={analytics.messages}
          />
        </div>

        {/* Conversations Volume Chart */}
        <Card className="overflow-hidden border border-gray-100 shadow-sm bg-white">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#8aa3d9]" />
                <h3 className="text-lg font-semibold text-gray-900">Conversations Volume</h3>
              </div>
              <div className="text-sm text-muted-foreground">
                Last 30 days
              </div>
            </div>
            <ChartContainer config={chartConfig} className="h-80">
              <BarChart
                accessibilityLayer
                data={chartData}
                margin={{
                  top: 20,
                  left: 12,
                  right: 12,
                }}
              >
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(value) => value.slice(0, 3)}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Bar 
                  dataKey="conversations" 
                  fill="var(--color-conversations)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AgentTrackTab; 