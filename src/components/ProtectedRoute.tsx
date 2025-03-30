
import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Spinner } from "@/components/ui/spinner";

type ProtectedRouteProps = {
  children: ReactNode;
  requireOrganization?: boolean;
};

const ProtectedRoute = ({ children, requireOrganization = true }: ProtectedRouteProps) => {
  const { user, organization, isLoading, isUserLoading, isProfileLoading } = useAuth();
  const location = useLocation();

  if (isUserLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
        <span className="ml-2 text-muted-foreground">Authenticating...</span>
      </div>
    );
  }

  if (!user) {
    // Save the current location they were trying to go to when redirected
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireOrganization && isProfileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center flex-col">
        <Spinner size="lg" />
        <span className="mt-4 text-muted-foreground">Loading organization data...</span>
      </div>
    );
  }

  if (requireOrganization && !organization && !isLoading) {
    // User is authenticated but doesn't have an organization
    return <Navigate to="/organization-setup" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
