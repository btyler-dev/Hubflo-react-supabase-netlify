import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { OnboardingStepProps, ReferralSource } from '@/types/onboarding.types';
import { useToast } from '@/hooks/use-toast';

type MainObjective = 'generate_leads' | 'close_deals' | 'streamline_communication' | 'better_support';

const MAIN_OBJECTIVES = [
  { value: 'generate_leads' as MainObjective, label: 'Generate more leads' },
  { value: 'close_deals' as MainObjective, label: 'Close more deals' },
  { value: 'streamline_communication' as MainObjective, label: 'Streamline client communication' },
  { value: 'better_support' as MainObjective, label: 'Provide better support' },
];

const REFERRAL_SOURCE_OPTIONS = [
  { value: 'google' as ReferralSource, label: 'Google' },
  { value: 'linkedin' as ReferralSource, label: 'LinkedIn' },
  { value: 'instagram' as ReferralSource, label: 'Instagram' },
  { value: 'facebook' as ReferralSource, label: 'Facebook' },
  { value: 'referral' as ReferralSource, label: 'Referral' },
  { value: 'other' as ReferralSource, label: 'Other' },
];

export function MainGoalStep({ data, onNext, onPrevious, isLoading, showPrevious = true }: OnboardingStepProps) {
  const { toast } = useToast();
  const [selectedObjectives, setSelectedObjectives] = useState<MainObjective[]>(
    data.onboarding_profile?.main_objectives || []
  );
  const [referralSource, setReferralSource] = useState<ReferralSource | undefined>(data.referral_source);

  const handleObjectiveToggle = (objective: MainObjective) => {
    setSelectedObjectives(prev => 
      prev.includes(objective)
        ? prev.filter(obj => obj !== objective)
        : [...prev, objective]
    );
  };

  const handleNext = async () => {
    if (selectedObjectives.length === 0 || !referralSource) return;

    try {
      await onNext({
        referral_source: referralSource,
        onboarding_profile: {
          ...data.onboarding_profile,
          main_objectives: selectedObjectives,
        },
      });
    } catch (error) {
      console.error('Error saving main goals:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save your goals. Please try again.'
      });
    }
  };

  const isValid = selectedObjectives.length > 0 && referralSource;

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">🎯 Your Main Goal</CardTitle>
          <CardDescription className="text-lg">
            So we can show you how AI agents can help.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Main Objectives */}
          <div className="space-y-4">
            <h3 id="objectives-label" className="text-lg font-medium">What's your main objective right now?</h3>
            <p className="text-sm text-muted-foreground">(select one or more)</p>
            <div 
              className="space-y-3" 
              role="group" 
              aria-labelledby="objectives-label"
              aria-describedby="objectives-description"
            >
              <div id="objectives-description" className="sr-only">
                Select one or more main objectives for your business
              </div>
              {MAIN_OBJECTIVES.map((objective) => (
                <div key={objective.value} className="flex items-center space-x-3">
                  <Checkbox
                    id={objective.value}
                    checked={selectedObjectives.includes(objective.value)}
                    onCheckedChange={() => handleObjectiveToggle(objective.value)}
                    disabled={isLoading}
                    aria-describedby={`${objective.value}-description`}
                  />
                  <Label
                    htmlFor={objective.value}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {objective.label}
                  </Label>
                  <span id={`${objective.value}-description`} className="sr-only">
                    {objective.label} objective option
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Referral Source */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">How did you hear about Hubflo?</h3>
            <Select
              value={referralSource}
              onValueChange={(value: ReferralSource) => setReferralSource(value)}
              disabled={isLoading}
            >
              <SelectTrigger className="h-12">
                <SelectValue placeholder="Select how you found us" />
              </SelectTrigger>
              <SelectContent>
                {REFERRAL_SOURCE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Navigation */}
          <div className={`flex pt-6 ${showPrevious ? 'justify-between' : 'justify-end'}`}>
            {showPrevious && (
              <Button
                variant="outline"
                onClick={onPrevious}
                disabled={isLoading}
                className="px-8"
              >
                Previous
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={!isValid || isLoading}
              className="px-8"
            >
              {isLoading ? 'Saving...' : 'Complete Onboarding'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 