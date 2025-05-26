import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOnboarding } from '@/contexts/OnboardingContext';
import { OnboardingProgress } from './OnboardingProgress';
import { BusinessProfileStep } from './steps/BusinessProfileStep';
import { MainGoalStep } from './steps/MainGoalStep';
import { OnboardingData } from '@/types/onboarding.types';
import { useToast } from '@/hooks/use-toast';

export function OnboardingFlow() {
  const { data, currentStep, totalSteps, isLoading, isNavigating, updateData, nextStep, previousStep, completeOnboarding } = useOnboarding();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const navigate = useNavigate();

  // Handle invalid step values with useEffect
  useEffect(() => {
    if (currentStep < 1 || currentStep > totalSteps) {
      console.error(`Invalid onboarding step: ${currentStep}. Valid steps are 1-${totalSteps}`);
      toast({
        variant: 'destructive',
        title: 'Navigation Error',
        description: `Invalid step ${currentStep}. The onboarding will be reset.`
      });
      // Note: Reset is now handled by the OnboardingContext
    }
  }, [currentStep, totalSteps, toast]);

  const handleStepNext = async (stepData: Partial<OnboardingData>) => {
    setIsProcessing(true);
    try {
      // Compute if this is the last step BEFORE updateData to avoid stale variable
      const isLastStep = currentStep === totalSteps;
      
      await updateData(stepData, true);
      
      if (isLastStep) {
      // Last step - complete onboarding
      await completeOnboarding();
      }
    } catch (error) {
      console.error('Error processing onboarding step:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save your progress. Please try again.'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const renderCurrentStep = () => {
    // Use combined loading state for better UX
    const combinedLoading = isLoading || isProcessing || isNavigating;
    
    const stepProps = {
      data,
      onNext: handleStepNext,
      onPrevious: previousStep,
      isLoading: combinedLoading,
      showPrevious: currentStep > 1,
    };

    switch (currentStep) {
      case 1:
        return <BusinessProfileStep {...stepProps} />;
      case 2:
        return <MainGoalStep {...stepProps} />;
      default:
        // Fallback for invalid steps (useEffect will handle the reset)
        return <BusinessProfileStep {...stepProps} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <OnboardingProgress currentStep={currentStep} totalSteps={totalSteps} />
        {renderCurrentStep()}
      </div>
    </div>
  );
} 