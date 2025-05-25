import React from 'react';
import { Progress } from '@/components/ui/progress';

interface OnboardingProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function OnboardingProgress({ currentStep, totalSteps }: OnboardingProgressProps) {
  // Handle edge cases: ensure totalSteps > 0 and clamp currentStep
  const safeTotalSteps = Math.max(totalSteps, 1);
  const safeCurrentStep = Math.max(0, Math.min(currentStep, safeTotalSteps));
  const progressPercentage = (safeCurrentStep / safeTotalSteps) * 100;

  return (
    <div className="w-full max-w-2xl mx-auto mb-8">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-muted-foreground">
          Step {safeCurrentStep} of {safeTotalSteps}
        </span>
        <span className="text-sm font-medium text-muted-foreground">
          {Math.round(progressPercentage)}% complete
        </span>
      </div>
      <Progress value={progressPercentage} className="h-2" />
    </div>
  );
} 