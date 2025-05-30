// Behavior Types
export interface Behavior {
  id: string;
  title: string;
  description: string;
  comment?: string | null;
  is_active?: boolean | null;
  agent_id: string;
  organization_id: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface TemplateBehavior {
  id: string;
  title: string;
  description: string;
  comment?: string | null;
  category?: string | null;
  emoji?: string | null;
  is_active?: boolean | null;
  created_at: string | null;
  updated_at: string | null;
}

// For form validation
export interface CreateBehaviorData {
  title: string;
  description: string;
  comment?: string;
  agent_id: string;
  organization_id: string;
}

export interface UpdateBehaviorData {
  title?: string;
  description?: string;
  comment?: string;
} 