import React from 'react';
import { OnboardingProvider } from '@/contexts/OnboardingContext';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';

export default function OnboardingPage() {
  const { user, organization, isLoading, isProfileLoading } = useAuth();

  // Show loading while checking auth state OR while profile/organization is loading
  const isStillLoading = isLoading || isProfileLoading || (user && !organization);

  if (isStillLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <div className="space-y-2">
            <p className="text-lg font-medium text-gray-900">Setting up your workspace</p>
            <p className="text-sm text-muted-foreground">
              {!user ? 'Checking authentication...' : 
               !organization ? 'Loading your organization...' : 
               'Preparing onboarding...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If still no organization after loading is complete, something went wrong
  if (!organization) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-xl">⚠️</div>
          <div className="space-y-2">
            <p className="text-lg font-medium text-gray-900">Organization not found</p>
            <p className="text-sm text-muted-foreground">
              There was an issue loading your organization data. Please try refreshing the page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Everything is ready - show the onboarding flow
  return (
    <OnboardingProvider>
      <OnboardingFlow />
    </OnboardingProvider>
  );
} 