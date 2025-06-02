// Onboarding flow types

export type CompanySize = 'just_me' | '2_people' | '3_5' | '6_10' | '10_plus' | '50_plus';

export type UserRole = 'founder_ceo' | 'ops_support' | 'sales' | 'marketing' | 'admin' | 'other';

export type ReferralSource = 'google' | 'linkedin' | 'instagram' | 'facebook' | 'referral' | 'other';

export type MainObjective = 'generate_leads' | 'close_deals' | 'streamline_communication' | 'better_support';

// New types for expanded onboarding
export type LeadVolume = 'few' | 'dozens' | 'hundreds';

export type ContactMethod = 'contact_form' | 'phone_calls' | 'emails' | 'live_chat';

export type InstantAnswerAvailable = 'yes' | 'no';

export type CrmSystem = 'none' | 'hubspot' | 'pipedrive' | 'zendesk' | 'salesforce' | 'zoho' | 'gohighlevel' | 'google_sheets' | 'other';

export type DailyContactVolume = 'few' | 'dozens' | 'hundreds';

export interface OnboardingProfile {
  user_role?: UserRole;
  main_objectives?: MainObjective[];
  // New lead generation and business context fields
  lead_volume?: LeadVolume;
  contact_methods?: ContactMethod[];
  instant_answer_available?: InstantAnswerAvailable;
  crm_systems?: CrmSystem[];
  daily_contact_volume?: DailyContactVolume;
  // Website and branding fields
  website?: string;
  brand_color?: string;
  logo_file?: File | null;
  // AI pitch message
  ai_pitch_message?: string;
  // Future fields will be added here as we expand the flow
}

export interface OnboardingMeta {
  completed: boolean;
  current_step: number;
  completed_steps: number[];
  started_at?: string;
  completed_at?: string;
  temp_data?: Record<string, unknown>;
}

export interface OnboardingData {
  company_size?: CompanySize;
  referral_source?: ReferralSource;
  onboarding_profile?: OnboardingProfile;
  onboarding_meta?: OnboardingMeta;
}

// Step configuration interface
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  stepNumber: number;
  isRequired: boolean;
  canSkip: boolean;
}

// Props for step components
export interface OnboardingStepProps {
  data: OnboardingData;
  onNext: (stepData: Partial<OnboardingData>) => Promise<void>;
  onPrevious: () => void;
  onSkip?: () => void;
  isLoading?: boolean;
  showPrevious?: boolean;
} 