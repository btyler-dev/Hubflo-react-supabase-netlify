import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { OnboardingData, OnboardingMeta } from '@/types/onboarding.types';
import { useToast } from '@/hooks/use-toast';

interface OnboardingContextType {
  data: OnboardingData;
  currentStep: number;
  totalSteps: number;
  isLoading: boolean;
  updateData: (stepData: Partial<OnboardingData>, advanceStep?: boolean) => Promise<void>;
  nextStep: () => void;
  previousStep: () => void;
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
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Load existing onboarding data when organization is available
  useEffect(() => {
    if (organization) {
      const existingData: OnboardingData = {
        company_size: (organization as any).company_size || undefined,
        referral_source: (organization as any).referral_source || undefined,
        onboarding_profile: (organization as any).onboarding_profile || undefined,
        onboarding_meta: (organization as any).onboarding_meta || {
          completed: false,
          current_step: 1,
          completed_steps: []
        }
      };
      
      setData(existingData);
      setCurrentStep(existingData.onboarding_meta?.current_step || 1);
    }
  }, [organization]);

  const updateData = async (stepData: Partial<OnboardingData>, advanceStep: boolean = false) => {
    if (!organization?.id) return;
    
    setIsLoading(true);
    try {
      const newData = { ...data, ...stepData };
      
      // Calculate the step to save (current step or next step if advancing)
      const stepToSave = advanceStep && currentStep < totalSteps ? currentStep + 1 : currentStep;
      
      // Update onboarding meta
      const updatedMeta: OnboardingMeta = {
        ...(newData.onboarding_meta || {}),
        completed: false,
        current_step: stepToSave,
        completed_steps: Array.from(new Set([
          ...(newData.onboarding_meta?.completed_steps || []),
          currentStep
        ]))
      };
      
      newData.onboarding_meta = updatedMeta;
      
      // Save to database
      const updatePayload: any = {};
      if (stepData.company_size !== undefined) updatePayload.company_size = stepData.company_size;
      if (stepData.referral_source !== undefined) updatePayload.referral_source = stepData.referral_source;
      if (stepData.onboarding_profile !== undefined) updatePayload.onboarding_profile = stepData.onboarding_profile;
      updatePayload.onboarding_meta = updatedMeta;

      const { error } = await supabase
        .from('organizations')
        .update(updatePayload as any)
        .eq('id', organization.id);

      if (error) throw error;

      setData(newData);
      await refreshProfile();
      
      console.log('Onboarding data updated:', newData);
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

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const previousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
    // If already on step 1, do nothing (don't go to step 0)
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