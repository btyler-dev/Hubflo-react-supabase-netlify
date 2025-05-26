import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { OnboardingStepProps, CompanySize, UserRole } from '@/types/onboarding.types';
import { useToast } from '@/hooks/use-toast';

const COMPANY_SIZE_OPTIONS = [
  { value: 'just_me' as CompanySize, label: 'Just me' },
  { value: '2_people' as CompanySize, label: '2 people' },
  { value: '3_5' as CompanySize, label: '3–5' },
  { value: '6_10' as CompanySize, label: '6–10' },
  { value: '10_plus' as CompanySize, label: '10+' },
  { value: '50_plus' as CompanySize, label: '50+' },
];

const USER_ROLE_OPTIONS = [
  { value: 'founder_ceo' as UserRole, label: 'Founder/CEO' },
  { value: 'ops_support' as UserRole, label: 'Ops/Support' },
  { value: 'sales' as UserRole, label: 'Sales' },
  { value: 'marketing' as UserRole, label: 'Marketing' },
  { value: 'admin' as UserRole, label: 'Admin' },
  { value: 'other' as UserRole, label: 'Other' },
];

export function BusinessProfileStep({ data, onNext, onPrevious, isLoading, showPrevious = false }: OnboardingStepProps) {
  const { toast } = useToast();
  const [companySize, setCompanySize] = useState<CompanySize | undefined>(data.company_size);
  const [userRole, setUserRole] = useState<UserRole | undefined>(data.onboarding_profile?.user_role);

  const handleNext = async () => {
    if (!companySize || !userRole) return;

    try {
      await onNext({
        company_size: companySize,
        onboarding_profile: {
          ...data.onboarding_profile,
          user_role: userRole,
        },
      });
    } catch (error) {
      console.error('Error saving business profile:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save your business profile. Please try again.'
      });
    }
  };

  const isValid = Boolean(companySize && userRole);

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">🧠 Business Profile</CardTitle>
          <CardDescription className="text-lg">
            Help us tailor your experience.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Company Size */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">What's the size of your company?</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {COMPANY_SIZE_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  variant={companySize === option.value ? 'default' : 'outline'}
                  className="h-12 text-sm"
                  onClick={() => setCompanySize(option.value)}
                  disabled={isLoading}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {/* User Role */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">What's your role in the business?</h3>
            <Select
              value={userRole}
              onValueChange={(value: UserRole) => setUserRole(value)}
              disabled={isLoading}
            >
              <SelectTrigger className="h-12">
                <SelectValue placeholder="Select your role" />
              </SelectTrigger>
              <SelectContent>
                {USER_ROLE_OPTIONS.map((option) => (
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
              {isLoading ? 'Saving...' : 'Next'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 