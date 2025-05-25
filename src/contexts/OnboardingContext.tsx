import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { OnboardingData, OnboardingMeta, OnboardingStep } from '@/types/onboarding.types';
import { CompanySize, ReferralSource, OnboardingProfile } from '@/types/onboarding.types';

interface OnboardingContextType {
  data: OnboardingData;
  currentStep: number;
  totalSteps: number;
  isLoading: boolean;
  updateData: (stepData: Partial<OnboardingData>, advanceStep?: boolean) => Promise<void>;
  nextStep: () => Promise<void>;
  previousStep: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

interface OnboardingProviderProps {
  children: React.ReactNode;
}

export function OnboardingProvider({ children }: OnboardingProviderProps) {
  const { organization, refreshProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Define the steps configuration - add new steps here
  const ONBOARDING_STEPS = [
    { id: 'business_profile', title: 'Business Profile' },
    { id: 'main_goals', title: 'Main Goals' },
    // Future steps will be added here
  ];
  
  const totalSteps = ONBOARDING_STEPS.length;
  
  const [data, setData] = useState<OnboardingData>({
    company_size: undefined,
    referral_source: undefined,
    onboarding_profile: undefined,
    onboarding_meta: {
      completed: false,
      current_step: 1,
      completed_steps: []
    }
  });
  const [isLoading, setIsLoading] = useState(false);

  // Derive currentStep from data instead of separate state
  const currentStep = data.onboarding_meta?.current_step || 1;

  // Load existing onboarding data when organization is available
  useEffect(() => {
    if (organization) {
      // Type-safe access to organization properties
      const orgData = organization as unknown as {
        company_size?: CompanySize;
        referral_source?: ReferralSource;
        onboarding_profile?: OnboardingProfile;
        onboarding_meta?: OnboardingMeta;
      };
      
      const existingData: OnboardingData = {
        company_size: orgData.company_size || undefined,
        referral_source: orgData.referral_source || undefined,
        onboarding_profile: orgData.onboarding_profile || undefined,
        onboarding_meta: orgData.onboarding_meta || {
          completed: false,
          current_step: 1,
          completed_steps: []
        }
      };
      
      setData(existingData);
    }
  }, [organization]);

  const updateData = async (stepData: Partial<OnboardingData>, advanceStep: boolean = false) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      // Use functional setState to avoid race conditions
      let updatedData: OnboardingData;
      let updatedMeta: OnboardingMeta;
      
      setData(prevData => {
        const newData = { ...prevData, ...stepData };
        
        // Calculate the step to save (current step or next step if advancing)
        const stepToSave = advanceStep && currentStep < totalSteps ? currentStep + 1 : currentStep;
        
        // Update onboarding meta
        updatedMeta = {
          ...(newData.onboarding_meta || {}),
          completed: false,
          current_step: stepToSave,
          completed_steps: Array.from(new Set([
            ...(newData.onboarding_meta?.completed_steps || []),
            currentStep
          ]))
        };
        
        newData.onboarding_meta = updatedMeta;
        updatedData = newData;
        
        return newData;
      });
      
      // Save to database with the updated data
      interface UpdatePayload {
        company_size?: CompanySize;
        referral_source?: ReferralSource;
        onboarding_profile?: OnboardingProfile;
        onboarding_meta: OnboardingMeta;
      }
      
      const updatePayload: UpdatePayload = {
        onboarding_meta: updatedMeta
      };
      if (stepData.company_size !== undefined) updatePayload.company_size = stepData.company_size;
      if (stepData.referral_source !== undefined) updatePayload.referral_source = stepData.referral_source;
      if (stepData.onboarding_profile !== undefined) updatePayload.onboarding_profile = stepData.onboarding_profile;

      const { error } = await supabase
        .from('organizations')
        .update(updatePayload as any)
        .eq('id', organization.id);

      if (error) throw error;

      await refreshProfile();
      
      console.log('Onboarding data updated:', updatedData);
    } catch (error) {
      console.error('Error updating onboarding data:', error);
      toast({
        variant: 'destructive',
        title: 'Error saving progress',
        description: 'Failed to save your progress. Please try again.'
      });
      throw error; // Re-throw so the calling function knows there was an error
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = async () => {
    if (currentStep < totalSteps) {
      const newStep = currentStep + 1;
      const updatedMeta: OnboardingMeta = {
        ...(data.onboarding_meta || {}),
        completed: false,
        current_step: newStep,
        completed_steps: Array.from(new Set([
          ...(data.onboarding_meta?.completed_steps || []),
          currentStep
        ]))
      };
      
      await updateData({ onboarding_meta: updatedMeta }, false);
    }
  };

  const previousStep = async () => {
    if (currentStep > 1) {
      const newStep = currentStep - 1;
      const updatedMeta: OnboardingMeta = {
        ...(data.onboarding_meta || {}),
        completed: false,
        current_step: newStep,
        completed_steps: data.onboarding_meta?.completed_steps || []
      };
      
      await updateData({ onboarding_meta: updatedMeta }, false);
    }
  };

  const completeOnboarding = async () => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      const completedMeta: OnboardingMeta = {
        ...(data.onboarding_meta || {}),
        completed: true,
        current_step: totalSteps,
        completed_steps: Array.from({ length: totalSteps }, (_, i) => i + 1),
        completed_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('organizations')
        .update({ onboarding_meta: completedMeta } as any)
        .eq('id', organization.id);

      if (error) throw error;

      await refreshProfile();
      
      console.log('Onboarding completed:', completedMeta);
      
      // Redirect to payment page
      navigate('/payment');
    } catch (error) {
      console.error('Error completing onboarding:', error);
      toast({
        variant: 'destructive',
        title: 'Error completing onboarding',
        description: 'Failed to complete onboarding. Please try again.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const value: OnboardingContextType = {
    data,
    currentStep,
    totalSteps,
    isLoading,
    updateData,
    nextStep,
    previousStep,
    completeOnboarding
  };

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
} 