import React from 'react';
import { OnboardingProvider } from '@/contexts/OnboardingContext';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import { OnboardingErrorBoundary } from '@/components/onboarding/OnboardingErrorBoundary';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';

export default function OnboardingPage() {
  const { user, organization, isLoading } = useAuth();

  // Show loading while checking auth state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If no organization, show loading (this shouldn't happen after registration)
  if (!organization) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading organization data...</p>
        </div>
      </div>
    );
  }

  // Always show the onboarding flow with error boundary protection
  return (
    <OnboardingErrorBoundary>
      <OnboardingProvider>
        <OnboardingFlow />
      </OnboardingProvider>
    </OnboardingErrorBoundary>
  );
} 