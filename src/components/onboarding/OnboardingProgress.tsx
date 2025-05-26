import React from 'react';
import { Progress } from '@/components/ui/progress';

interface OnboardingProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function OnboardingProgress({ currentStep, totalSteps }: OnboardingProgressProps) {
  // Handle edge cases: ensure totalSteps > 0 and clamp currentStep to at least 1
  const safeTotalSteps = Math.max(totalSteps, 1);
  const safeCurrentStep = Math.max(1, Math.min(currentStep, safeTotalSteps));
  const progressPercentage = ((safeCurrentStep - 1) / (safeTotalSteps - 1)) * 100;

  return (
    <div className="w-full max-w-2xl mx-auto mb-12">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to Hubflo</h1>
        <p className="text-lg text-gray-600">Let's set up your AI agent in just a few steps</p>
      </div>
      
      <div className="bg-white rounded-lg p-6 shadow-sm border">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-medium text-gray-700">
            Step {safeCurrentStep} of {safeTotalSteps}
        </span>
          <span className="text-sm font-medium text-gray-700">
          {Math.round(progressPercentage)}% complete
        </span>
        </div>
        <Progress value={progressPercentage} className="h-3" />
      </div>
    </div>
  );
} 