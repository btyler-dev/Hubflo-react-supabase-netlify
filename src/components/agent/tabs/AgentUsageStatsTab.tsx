
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Users, MessageSquare, Cpu } from "lucide-react";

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
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="bg-muted rounded-full p-4 mb-4">
              <BarChart className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No usage data available</h3>
            <p className="text-muted-foreground max-w-md">
              Once your agent is live and receiving traffic, usage statistics will be displayed here.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentUsageStatsTab;
