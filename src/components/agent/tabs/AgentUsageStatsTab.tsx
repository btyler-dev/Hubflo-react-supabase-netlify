
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

type AgentUsageStatsTabProps = {
  agent: any;
};

const AgentUsageStatsTab = ({ agent }: AgentUsageStatsTabProps) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Usage Statistics</CardTitle>
          <CardDescription>
            Analytics and usage data for your agent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState 
            icon={BarChart}
            title="No usage data available"
            description="Once your agent is live and receiving traffic, usage statistics will be displayed here."
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentUsageStatsTab;
