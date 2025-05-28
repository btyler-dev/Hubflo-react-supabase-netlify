import { Database } from "@/integrations/supabase/types";

export type Tables = Database["public"]["Tables"];

export type Plan = Tables["plans"]["Row"] & {
  features: PlanFeatures;
};

export type PlanFeatures = Tables["plan_features"]["Row"];

export type Organization = Tables["organizations"]["Row"] & {
  plan?: Plan;
};

// Export commonly used types
export type PlanInsert = Tables["plans"]["Insert"];
export type PlanUpdate = Tables["plans"]["Update"];
export type PlanFeaturesInsert = Tables["plan_features"]["Insert"];
export type PlanFeaturesUpdate = Tables["plan_features"]["Update"];
export type OrganizationUpdate = Tables["organizations"]["Update"];
