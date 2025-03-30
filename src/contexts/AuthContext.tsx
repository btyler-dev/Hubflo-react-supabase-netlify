
import { createContext, useContext, ReactNode } from "react";
import { Session, User, AuthError } from "@supabase/supabase-js";
import { useAuthState } from "@/hooks/auth/useAuthState";
import { useUserProfile } from "@/hooks/auth/useUserProfile";
import { useAuthMethods } from "@/hooks/auth/useAuthMethods";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isUserLoading: boolean;
  isProfileLoading: boolean;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<{
    error: AuthError | Error | null;
  }>;
  signUp: (email: string, password: string) => Promise<{
    error: AuthError | Error | null;
  }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{
    error: AuthError | Error | null;
  }>;
  updatePassword: (password: string) => Promise<{
    error: AuthError | Error | null;
  }>;
  userProfile: any | null;
  organization: any | null;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, session, isLoading: isUserLoading, setIsLoading } = useAuthState();
  const { userProfile, organization, refreshProfile, isLoading: isProfileLoading } = useUserProfile(user);
  const { signIn, signUp, signOut, resetPassword, updatePassword } = useAuthMethods(setIsLoading);

  // Combined loading state
  const isLoading = isUserLoading || isProfileLoading;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isUserLoading,
        isProfileLoading,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updatePassword,
        userProfile,
        organization,
        refreshProfile,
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
