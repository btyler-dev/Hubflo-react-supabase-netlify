
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { BarChart, TrendingUp, Users } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Spinner } from "@/components/ui/spinner";

interface UsageStat {
  date: string;
  conversations_count: number;
  messages_count: number;
  tokens_used: number;
}

interface AgentUsageStatsCardProps {
  agentId?: string;
  limit?: number;
}

const AgentUsageStatsCard = ({ agentId, limit = 7 }: AgentUsageStatsCardProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<UsageStat[]>([]);

  useEffect(() => {
    if (!agentId) return;

    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("agent_usage_stats")
          .select("*")
          .eq("agent_id", agentId)
          .order("date", { ascending: false })
          .limit(limit);

        if (error) throw error;
        setStats(data || []);
      } catch (error) {
        console.error("Error fetching agent usage stats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [agentId, limit]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Usage Statistics</CardTitle>
          <CardDescription>
            Track how users are interacting with your agent.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-12">
          <Spinner size="lg" />
        </CardContent>
      </Card>
    );
  }

  if (!stats.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Usage Statistics</CardTitle>
          <CardDescription>
            Track how users are interacting with your agent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={BarChart}
            title="No usage data yet"
            description="Usage statistics will appear here once your agent is active. Track conversations, user retention, and more."
            iconSize={48}
          />
        </CardContent>
      </Card>
    );
  }

  // If we have data, we could display it in a more meaningful way
  // This is just a placeholder for now - you'd likely want to add charts using recharts
  const totalConversations = stats.reduce((sum, stat) => sum + (stat.conversations_count || 0), 0);
  const totalMessages = stats.reduce((sum, stat) => sum + (stat.messages_count || 0), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Usage Statistics</CardTitle>
        <CardDescription>
          Track how users are interacting with your agent.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2 text-muted-foreground">
              <Users size={16} />
              <span className="text-sm font-medium">Total Conversations</span>
            </div>
            <p className="text-2xl font-bold">{totalConversations}</p>
          </div>
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2 text-muted-foreground">
              <TrendingUp size={16} />
              <span className="text-sm font-medium">Total Messages</span>
            </div>
            <p className="text-2xl font-bold">{totalMessages}</p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          <p className="mb-2">Showing data for the past {stats.length} days</p>
          <p>More detailed analytics will be available in a future update.</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AgentUsageStatsCard;
