// Onboarding flow types

export type CompanySize = 'just_me' | '2_people' | '3_5' | '6_10' | '10_plus' | '50_plus';

export type UserRole = 'founder_ceo' | 'ops_support' | 'sales' | 'marketing' | 'admin' | 'other';

export type ReferralSource = 'google' | 'linkedin' | 'instagram' | 'facebook' | 'referral' | 'other';

export type MainObjective = 'generate_leads' | 'close_deals' | 'streamline_communication' | 'better_support';

export interface OnboardingProfile {
  user_role?: UserRole;
  main_objectives?: MainObjective[];
  // Future fields will be added here as we expand the flow
}

export interface OnboardingMeta {
  completed: boolean;
  current_step: number;
  completed_steps: number[];
  started_at?: string;
  completed_at?: string;
  temp_data?: Record<string, any>;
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