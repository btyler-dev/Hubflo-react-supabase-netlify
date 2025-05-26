import { supabase } from '@/integrations/supabase/client';
import { OnboardingData, OnboardingMeta, CompanySize, ReferralSource, OnboardingProfile } from '@/types/onboarding.types';

export interface OnboardingServiceResponse<T = any> {
  data: T | null;
  error: Error | null;
}

export interface UpdateOnboardingPayload {
  company_size?: CompanySize;
  referral_source?: ReferralSource;
  onboarding_profile?: OnboardingProfile;
  onboarding_meta: OnboardingMeta;
}

export const onboardingService = {
  /**
   * Update onboarding data for an organization
   */
  async updateOnboardingData(
    organizationId: string, 
    stepData: Partial<OnboardingData>,
    currentStep: number,
    totalSteps: number,
    advanceStep: boolean = false
  ): Promise<OnboardingServiceResponse<OnboardingData>> {
    try {
      // Calculate the step to save (current step or next step if advancing)
      const stepToSave = advanceStep && currentStep < totalSteps ? currentStep + 1 : currentStep;
      
      // Build the updated meta
      const updatedMeta: OnboardingMeta = {
        completed: false,
        current_step: stepToSave,
        completed_steps: Array.from(new Set([
          ...(stepData.onboarding_meta?.completed_steps || []),
          ...(advanceStep ? [currentStep] : [])
        ]))
      };

      // Prepare the update payload with proper typing
      const updatePayload: UpdateOnboardingPayload = {
        onboarding_meta: updatedMeta
      };

      // Only include fields that are being updated
      if (stepData.company_size !== undefined) {
        updatePayload.company_size = stepData.company_size;
      }
      if (stepData.referral_source !== undefined) {
        updatePayload.referral_source = stepData.referral_source;
      }
      if (stepData.onboarding_profile !== undefined) {
        updatePayload.onboarding_profile = stepData.onboarding_profile;
      }

      const { error } = await supabase
        .from('organizations')
        .update(updatePayload)
        .eq('id', organizationId);

      if (error) {
        throw new Error(`Failed to update onboarding data: ${error.message}`);
      }

      // Return the updated data
      const updatedData: OnboardingData = {
        ...stepData,
        onboarding_meta: updatedMeta
      };

      return { data: updatedData, error: null };
    } catch (error) {
      console.error('Error in updateOnboardingData:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error occurred')
      };
    }
  },

  /**
   * Update only the navigation step (for next/previous navigation)
   */
  async updateNavigationStep(
    organizationId: string,
    newStep: number,
    completedSteps: number[]
  ): Promise<OnboardingServiceResponse<OnboardingMeta>> {
    try {
      const updatedMeta: OnboardingMeta = {
        completed: false,
        current_step: newStep,
        completed_steps: completedSteps
      };

      const { error } = await supabase
        .from('organizations')
        .update({ onboarding_meta: updatedMeta })
        .eq('id', organizationId);

      if (error) {
        throw new Error(`Failed to update navigation step: ${error.message}`);
      }

      return { data: updatedMeta, error: null };
    } catch (error) {
      console.error('Error in updateNavigationStep:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error occurred')
      };
    }
  },

  /**
   * Complete the onboarding process
   */
  async completeOnboarding(
    organizationId: string,
    totalSteps: number
  ): Promise<OnboardingServiceResponse<OnboardingMeta>> {
    try {
      const completedMeta: OnboardingMeta = {
        completed: true,
        current_step: totalSteps,
        completed_steps: Array.from({ length: totalSteps }, (_, i) => i + 1),
        completed_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('organizations')
        .update({ onboarding_meta: completedMeta })
        .eq('id', organizationId);

      if (error) {
        throw new Error(`Failed to complete onboarding: ${error.message}`);
      }

      return { data: completedMeta, error: null };
    } catch (error) {
      console.error('Error in completeOnboarding:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error occurred')
      };
    }
  },

  /**
   * Reset onboarding to step 1 (for error recovery)
   */
  async resetOnboarding(organizationId: string): Promise<OnboardingServiceResponse<OnboardingMeta>> {
    try {
      const resetMeta: OnboardingMeta = {
        completed: false,
        current_step: 1,
        completed_steps: []
      };

      const { error } = await supabase
        .from('organizations')
        .update({ onboarding_meta: resetMeta })
        .eq('id', organizationId);

      if (error) {
        throw new Error(`Failed to reset onboarding: ${error.message}`);
      }

      return { data: resetMeta, error: null };
    } catch (error) {
      console.error('Error in resetOnboarding:', error);
      return {
        data: null,
        error: error instanceof Error ? error : new Error('Unknown error occurred')
      };
    }
  }
}; 