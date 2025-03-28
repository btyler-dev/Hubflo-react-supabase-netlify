
import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

type ProtectedRouteProps = {
  children: ReactNode;
};

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, isLoading, needsOrganizationSetup } = useAuth();
  const location = useLocation();
  const currentPath = location.pathname;

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    // Save the current location they were trying to go to when redirected
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user needs to set up an organization and isn't already on the organization setup page
  if (needsOrganizationSetup && currentPath !== "/organization-setup") {
    return <Navigate to="/organization-setup" replace />;
  }

  // If user is on the organization setup page but already has an organization
  if (!needsOrganizationSetup && currentPath === "/organization-setup") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
