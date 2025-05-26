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
      // Calculate the step to save (current step or next step if advancing)
      const stepToSave = advanceStep && currentStep < totalSteps ? currentStep + 1 : currentStep;
      
      // Update onboarding meta
      const updatedMeta: OnboardingMeta = {
        ...(data.onboarding_meta || {}),
        completed: false,
        current_step: stepToSave,
        completed_steps: Array.from(new Set([
          ...(data.onboarding_meta?.completed_steps || []),
          ...(advanceStep ? [currentStep] : [])
        ]))
      };
      
      // Prepare the new data
      const newData = { 
        ...data, 
        ...stepData, 
        onboarding_meta: updatedMeta 
      };
      
      // Update local state first for immediate UI feedback
      setData(newData);
      
      // Save to database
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

      // Only refresh profile if we're saving actual data changes, not just navigation
      if (stepData.company_size !== undefined || stepData.referral_source !== undefined || stepData.onboarding_profile !== undefined) {
        await refreshProfile();
      }
      
      console.log('Onboarding data updated:', newData);
    } catch (error) {
      console.error('Error updating onboarding data:', error);
      // Revert local state on error
      setData(data);
      toast({
        variant: 'destructive',
        title: 'Error saving progress',
        description: 'Failed to save your progress. Please try again.'
      });
      throw error;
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
      
      // Update local state immediately
      setData(prev => ({ ...prev, onboarding_meta: updatedMeta }));
      
      // Then update database without refreshing profile (just navigation)
      try {
        const { error } = await supabase
          .from('organizations')
          .update({ onboarding_meta: updatedMeta } as any)
          .eq('id', organization!.id);

        if (error) throw error;
      } catch (error) {
        console.error('Error updating step:', error);
        // Revert on error
        setData(data);
        toast({
          variant: 'destructive',
          title: 'Navigation Error',
          description: 'Failed to navigate to next step.'
        });
      }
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
      
      // Update local state immediately
      setData(prev => ({ ...prev, onboarding_meta: updatedMeta }));
      
      // Then update database without refreshing profile (just navigation)
      try {
        const { error } = await supabase
          .from('organizations')
          .update({ onboarding_meta: updatedMeta } as any)
          .eq('id', organization!.id);

        if (error) throw error;
      } catch (error) {
        console.error('Error updating step:', error);
        // Revert on error
        setData(data);
        toast({
          variant: 'destructive',
          title: 'Navigation Error',
          description: 'Failed to navigate to previous step.'
        });
      }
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