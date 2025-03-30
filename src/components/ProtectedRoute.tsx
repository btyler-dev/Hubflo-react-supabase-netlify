
import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Spinner } from "@/components/ui/spinner";

type ProtectedRouteProps = {
  children: ReactNode;
  requireOrganization?: boolean;
};

const ProtectedRoute = ({ children, requireOrganization = true }: ProtectedRouteProps) => {
  const { user, isUserLoading } = useAuth();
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

  // We no longer check for organization or redirect to organization-setup
  // The organization is created during signup

  return <>{children}</>;
};

export default ProtectedRoute;
