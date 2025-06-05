import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface AuthGuardProps {
  children: ReactNode;
}

export const AuthGuard = ({ children }: AuthGuardProps) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  // If auth is still initializing, don't render anything yet
  if (isLoading) {
    return null;
  }

  // If user is not authenticated, redirect to register page
  // Pass the attempted location so we can redirect back after registration
  if (!user) {
    return <Navigate to="/register" state={{ from: location }} replace />;
  }

  // If user is authenticated, render the children
  return <>{children}</>;
}; 