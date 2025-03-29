
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { BarChart } from "lucide-react";

const AgentUsageStatsCard = () => {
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
};

export default AgentUsageStatsCard;
