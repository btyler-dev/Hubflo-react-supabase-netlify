import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOnboarding } from '@/contexts/OnboardingContext';
import { OnboardingProgress } from './OnboardingProgress';
import { BusinessProfileStep } from './steps/BusinessProfileStep';
import { MainGoalStep } from './steps/MainGoalStep';
import { OnboardingData } from '@/types/onboarding.types';
import { useToast } from '@/hooks/use-toast';

export function OnboardingFlow() {
  const { data, currentStep, totalSteps, isLoading, updateData, nextStep, previousStep, completeOnboarding } = useOnboarding();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const navigate = useNavigate();

  const handleStepNext = async (stepData: Partial<OnboardingData>) => {
    setIsProcessing(true);
    try {
      await updateData(stepData, true);
      
      if (currentStep === totalSteps) {
        // Last step - complete onboarding
        await completeOnboarding();
      } else {
        nextStep();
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
    const stepProps = {
      data,
      onNext: handleStepNext,
      onPrevious: previousStep,
      isLoading: isLoading || isProcessing,
      showPrevious: currentStep > 1,
    };

    switch (currentStep) {
      case 1:
        return <BusinessProfileStep {...stepProps} />;
      case 2:
        return <MainGoalStep {...stepProps} />;
      default:
        // Defensive programming: handle unexpected step values
        console.error(`Unexpected onboarding step: ${currentStep}. Valid steps are 1-${totalSteps}`);
        toast({
          variant: 'destructive',
          title: 'Navigation Error',
          description: `Invalid step ${currentStep}. Redirecting to step 1.`
        });
        // Reset to first step if we encounter an invalid step
        setTimeout(() => {
          if (currentStep !== 1) {
            // Only reset if we're not already on step 1 to avoid infinite loops
            navigate('/user-onboarding'); // Use React Router navigation
          }
        }, 2000);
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