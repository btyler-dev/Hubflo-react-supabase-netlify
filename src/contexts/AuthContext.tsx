import { createContext, useContext, ReactNode } from "react";
import { Session, User, AuthError } from "@supabase/supabase-js";
import { useAuthState } from "@/hooks/auth/useAuthState";
import { useFetchUserProfile } from "@/hooks/auth/useFetchUserProfile";
import { useAuthMethods } from "@/hooks/auth/useAuthMethods";
import { useAdminStatus } from "@/hooks/auth/useAdminStatus";
import { Tables } from "@/types/database.types";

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
  const { user, session, isLoading: isAuthLoading, setIsLoading } = useAuthState();
  const {
    userProfile,
    organization,
    isLoading: isProfileLoading,
    refreshProfile
  } = useFetchUserProfile(user);

  const { signIn, signUp, signOut, resetPassword, updatePassword } = useAuthMethods(setIsLoading);
  const { isAdmin, isLoading: isAdminLoading } = useAdminStatus();

  const isLoading = isAuthLoading;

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
