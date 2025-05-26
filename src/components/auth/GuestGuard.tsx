import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface GuestGuardProps {
  children: ReactNode;
}

export const GuestGuard = ({ children }: GuestGuardProps) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  
  // If auth is still loading, don't render anything yet
  if (isLoading) {
    return null;
  }

  // If user is already authenticated, redirect to dashboard or the intended destination
  if (user) {
    // Get the redirect path from state or default to user-onboarding
    const from = location.state?.from?.pathname || "/user-onboarding";
    return <Navigate to={from} replace />;
  }

  // If user is not authenticated, render the children (login/register)
  return <>{children}</>;
}; 