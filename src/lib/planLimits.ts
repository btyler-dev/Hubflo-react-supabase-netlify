import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/types/database.types";

export interface PlanLimitError {
  message: string;
  limit: number;
  current: number;
}

export async function checkPlanLimits(organizationId: string): Promise<PlanLimitError | null> {
  // Get organization and its plan
  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .select(`
      *,
      plans!inner (
        *,
        plan_features!inner (*)
      )
    `)
    .eq("id", organizationId)
    .single();

  if (orgError || !organization) {
    throw new Error("Failed to fetch organization data");
  }

  const plan = organization.plans;
  const features = plan.plan_features[0]; // Get the first (and should be only) plan feature

  // Check active agents limit
  if (features.max_active_agents !== null) {
    const activeAgents = organization.active_agents_count || 0;
    if (activeAgents >= features.max_active_agents) {
      return {
        message: `You have reached the maximum number of active agents (${features.max_active_agents}) for your plan.`,
        limit: features.max_active_agents,
        current: activeAgents
      };
    }
  }

  // Check monthly conversations limit
  const conversationsThisMonth = organization.conversations_this_month || 0;
  if (conversationsThisMonth >= features.max_conversations_per_month) {
    return {
      message: `You have reached the maximum number of monthly conversations (${features.max_conversations_per_month}) for your plan.`,
      limit: features.max_conversations_per_month,
      current: conversationsThisMonth
    };
  }

  // Check knowledge items limit
  if (features.max_knowledge_items !== null) {
    const knowledgeItems = organization.knowledge_items_count || 0;
    if (knowledgeItems >= features.max_knowledge_items) {
      return {
        message: `You have reached the maximum number of knowledge items (${features.max_knowledge_items}) for your plan.`,
        limit: features.max_knowledge_items,
        current: knowledgeItems
      };
    }
  }

  // Check files limit
  if (features.max_files !== null) {
    const files = organization.files_count || 0;
    if (files >= features.max_files) {
      return {
        message: `You have reached the maximum number of files (${features.max_files}) for your plan.`,
        limit: features.max_files,
        current: files
      };
    }
  }

  // Check storage limit
  const storageUsage = organization.storage_usage_mb || 0;
  if (storageUsage >= features.max_storage_mb) {
    return {
      message: `You have reached the maximum storage limit (${features.max_storage_mb}MB) for your plan.`,
      limit: features.max_storage_mb,
      current: storageUsage
    };
  }

  return null;
}

export async function checkFeatureAvailability(organizationId: string, feature: keyof Tables<"plan_features">): Promise<boolean> {
  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .select(`
      *,
      plans!inner (
        *,
        plan_features!inner (*)
      )
    `)
    .eq("id", organizationId)
    .single();

  if (orgError || !organization) {
    throw new Error("Failed to fetch organization data");
  }

  return organization.plans.plan_features[0][feature] === true;
} 