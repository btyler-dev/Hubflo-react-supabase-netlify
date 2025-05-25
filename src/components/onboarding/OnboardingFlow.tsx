import React from 'react';
import { useOnboarding } from '@/contexts/OnboardingContext';
import { OnboardingProgress } from './OnboardingProgress';
import { BusinessProfileStep } from './steps/BusinessProfileStep';
import { MainGoalStep } from './steps/MainGoalStep';

export function OnboardingFlow() {
  const { data, currentStep, totalSteps, isLoading, updateData, nextStep, previousStep, completeOnboarding } = useOnboarding();

  const handleStepNext = async (stepData: any) => {
    await updateData(stepData);
    
    if (currentStep === totalSteps) {
      // Last step - complete onboarding
      await completeOnboarding();
    } else {
      nextStep();
    }
  };

  const renderCurrentStep = () => {
    const stepProps = {
      data,
      onNext: handleStepNext,
      onPrevious: previousStep,
      isLoading,
    };

    switch (currentStep) {
      case 1:
        return <BusinessProfileStep {...stepProps} />;
      case 2:
        return <MainGoalStep {...stepProps} />;
      default:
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