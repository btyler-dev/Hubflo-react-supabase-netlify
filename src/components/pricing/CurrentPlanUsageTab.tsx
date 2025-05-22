import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Plan } from "@/types/supabase";

interface CurrentPlanUsageTabProps {
  currentPlan: Plan;
  organization: any;
}

const getUsagePercentage = (current: number, limit: number | null) => {
  if (limit === null) return 0;          // unlimited
  if (limit <= 0) return 100;            // feature disabled
  return Math.min(Math.round((current / limit) * 100), 100);
};

const renderLimit = (current: number, limit: number | null) => (
  <span>
    {current} / {limit === null ? <span className="text-xl font-medium">∞</span> : limit}
  </span>
);

export const CurrentPlanUsageTab = ({ currentPlan, organization }: CurrentPlanUsageTabProps) => {
  return (
    <Card className="max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>Current Plan: {currentPlan.name}</CardTitle>
        <CardDescription>Your current usage and limits</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Active Agents</span>
              {renderLimit(organization.active_agents_count || 0, currentPlan.features.max_active_agents)}
            </div>
            <div className="w-full rounded-full border border-gray-200">
              <Progress value={getUsagePercentage(organization.active_agents_count || 0, currentPlan.features.max_active_agents)} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Monthly Conversations</span>
              {renderLimit(organization.conversations_this_month || 0, currentPlan.features.max_conversations_per_month)}
            </div>
            <div className="w-full rounded-full border border-gray-200">
              <Progress value={getUsagePercentage(organization.conversations_this_month || 0, currentPlan.features.max_conversations_per_month)} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Knowledge Items</span>
              {renderLimit(organization.knowledge_items_count || 0, currentPlan.features.max_knowledge_items)}
            </div>
            <div className="w-full rounded-full border border-gray-200">
              <Progress value={getUsagePercentage(organization.knowledge_items_count || 0, currentPlan.features.max_knowledge_items)} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Files</span>
              {renderLimit(organization.files_count || 0, currentPlan.features.max_files)}
            </div>
            <div className="w-full rounded-full border border-gray-200">
              <Progress value={getUsagePercentage(organization.files_count || 0, currentPlan.features.max_files)} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Storage</span>
              <span>{organization.storage_usage_mb || 0}MB / {currentPlan.features.max_storage_mb}MB</span>
            </div>
            <div className="w-full rounded-full border border-gray-200">
              <Progress value={getUsagePercentage(organization.storage_usage_mb || 0, currentPlan.features.max_storage_mb)} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CurrentPlanUsageTab; 