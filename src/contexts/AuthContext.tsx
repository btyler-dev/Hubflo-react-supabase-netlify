import { createContext, useContext, ReactNode, useEffect } from "react";
import { Session, User, AuthError } from "@supabase/supabase-js";
import { useAuthState } from "@/hooks/auth/useAuthState";
import { useFetchUserProfile } from "@/hooks/auth/useFetchUserProfile";
import { useAuthMethods } from "@/hooks/auth/useAuthMethods";
import { useAdminStatus } from "@/hooks/auth/useAdminStatus";
import { Tables } from "@/types/database.types";
import { redirectService } from "@/services/redirectService";
import { useNavigate, useLocation } from "react-router-dom";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<{
    error: AuthError | Error | null;
    redirectTo: string | null;
  }>;
  signUp: (email: string, password: string, organizationName?: string) => Promise<{
    error: AuthError | Error | null;
  }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{
    error: AuthError | Error | null;
  }>;
  updatePassword: (password: string) => Promise<{
    error: AuthError | Error | null;
  }>;
  userProfile: Tables<"profiles"> | null;
  organization: Tables<"organizations"> | null;
  isProfileLoading: boolean;
  refreshProfile: () => void;
  updateOrganization?: (data: Partial<Tables<"organizations">>) => Promise<void>;
  isAdmin?: boolean;
  isAdminLoading?: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const { user, session, isLoading: isAuthLoading, setIsLoading, lastAuthEvent } = useAuthState();
  const {
    userProfile,
    organization,
    isLoading: isProfileLoading,
    refreshProfile
  } = useFetchUserProfile(user);

  const { signIn, signUp, signOut, resetPassword, updatePassword } = useAuthMethods(setIsLoading);
  const { isAdmin, isLoading: isAdminLoading } = useAdminStatus();

  const isLoading = isAuthLoading;

  // Handle post-auth redirects after organization data is loaded
  useEffect(() => {
    const handlePostAuthRedirect = async () => {
      // Skip if still loading or no user
      if (isAuthLoading || isProfileLoading || !user) return;
      
      // Only handle redirects for sign in events
      if (lastAuthEvent !== 'SIGNED_IN' && lastAuthEvent !== 'USER_UPDATED') return;
      
      // Skip if no profile yet (still loading)
      if (!userProfile) return;
      
      console.log('[AuthContext] Checking for post-auth redirect:', {
        lastAuthEvent,
        pathname: location.pathname,
        state: location.state,
        organization: organization?.id
      });
      
      // Define path categories
      const authenticatedPaths = ['/', '/home', '/agents', '/inbox', '/knowledge', '/settings', '/pricing', '/user-onboarding', '/payment'];
      const publicPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/chat/', '/auth/'];
      
      const isOnAuthenticatedPath = authenticatedPaths.some(path => 
        location.pathname === path || location.pathname.startsWith(path + '/')
      );
      const isOnPublicPath = publicPaths.some(path => 
        location.pathname === path || location.pathname.startsWith(path)
      );
      
      // Check for intended destination first (for protected routes)
      const intendedPath = redirectService.getAndClearIntendedDestination();
      
      if (intendedPath && !location.state?.isNewUser) {
        console.log('[AuthContext] Redirecting to intended destination:', intendedPath);
        navigate(intendedPath, { replace: true });
        return;
      }
      
      // If we're on a public/auth page or explicitly marked as coming from auth, determine redirect
      if (isOnPublicPath || location.state?.fromAuth || location.state?.isNewUser) {
        // Determine redirect based on user state
        const decision = await redirectService.getPostAuthRedirect(
          user,
          organization,
          location.state?.isNewUser
        );
        
        console.log('[AuthContext] Redirect decision:', decision);
        
        // Only redirect if we're not already on the target path
        if (location.pathname !== decision.path) {
          navigate(decision.path, { replace: true });
        }
      }
    };

    handlePostAuthRedirect();
  }, [user, organization, userProfile, isAuthLoading, isProfileLoading, lastAuthEvent, location, navigate]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updatePassword,
        userProfile,
        organization,
        isProfileLoading,
        refreshProfile,
        isAdmin,
        isAdminLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
