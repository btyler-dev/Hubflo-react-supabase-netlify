import { useState } from "react";
import { AuthError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import analytics from "@/hooks/useAnalytics";

// Module-level variable to track the visibility change handler
let visibilityChangeHandler: (() => void) | null = null;

export function useAuthMethods(setIsLoading: (value: boolean) => void) {
  const { toast } = useToast();

  const signIn = async (email: string, password: string, rememberMe = true) => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Authentication failed",
          description: error.message,
        });
        return { error, redirectTo: null };
      }

      // Handle remember me functionality after successful login
      if (!rememberMe && data.session) {
        // For non-persistent sessions, set an expiration marker
        sessionStorage.setItem("auth-temporary-session", "true");
        
        // Remove any existing visibility change handler first to prevent duplicates
        if (visibilityChangeHandler) {
          document.removeEventListener("visibilitychange", visibilityChangeHandler);
        }
        
        // Create and store the new visibility change handler
        // This is more reliable than beforeunload for async operations
        visibilityChangeHandler = () => {
          if (document.visibilityState === 'hidden' && 
              sessionStorage.getItem("auth-temporary-session")) {
            // Clean up immediately to prevent multiple calls
            sessionStorage.removeItem("auth-temporary-session");
            
            // Async signOut has more time to complete with visibilitychange
            supabase.auth.signOut().catch(error => {
              console.error('Error during automatic sign out:', error);
            });
          }
        };
        document.addEventListener("visibilitychange", visibilityChangeHandler);
      } else {
        // For persistent sessions, clean up any existing handler
        if (visibilityChangeHandler) {
          document.removeEventListener("visibilitychange", visibilityChangeHandler);
          visibilityChangeHandler = null;
        }
        sessionStorage.removeItem("auth-temporary-session");
      }

      // Track sign in event in Segment
      if (data.user) {
        analytics.trackSignIn(data.user.id, {
          email: data.user.email,
          auth_provider: "email",
        });
      }

      toast({
        variant: "success",
        title: "Welcome back!",
        description: "You have successfully signed in.",
      });

      // Don't return a hardcoded redirect - let the auth state change handler decide
      return { error: null, redirectTo: null };
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Authentication failed",
        description: "An unexpected error occurred. Please try again.",
      });
      return { error: error as Error, redirectTo: null };
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    organizationName?: string
  ) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            organization_name: organizationName || "",
          },
        },
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Registration failed",
          description: error.message,
        });
        return { error };
      }

      // Track sign up event in Segment
      if (data.user) {
        analytics.trackSignUp(data.user.id, {
          email: data.user.email,
          organization_name: organizationName,
          auth_provider: "email",
        });
      }

      toast({
        variant: "success",
        title: "Account created",
        description: "Please check your email to confirm your account.",
      });

      return { error: null };
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Registration failed",
        description: "An unexpected error occurred. Please try again.",
      });
      return { error: error as Error };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setIsLoading(true);

      // Reset analytics before signing out
      analytics.reset();

      await supabase.auth.signOut();
      
      // Clean up any temporary session storage and event listeners
      sessionStorage.removeItem("auth-temporary-session");
      
      // Remove visibility change event listener if it exists
      if (visibilityChangeHandler) {
        document.removeEventListener("visibilitychange", visibilityChangeHandler);
        visibilityChangeHandler = null;
      }

      toast({
        title: "Signed out",
        description: "You have been signed out successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Sign out failed",
        description: "An error occurred while signing out. Please try again.",
      });
      console.error("Sign out error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Password reset failed",
          description: error.message,
        });
        return { error };
      }

      toast({
        title: "Password reset email sent",
        description: "Check your email for a password reset link.",
      });

      return { error: null };
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Password reset failed",
        description: "An unexpected error occurred. Please try again.",
      });
      return { error: error as Error };
    } finally {
      setIsLoading(false);
    }
  };

  const updatePassword = async (password: string) => {
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Password update failed",
          description: error.message,
        });
        return { error };
      }

      toast({
        title: "Password updated",
        description: "Your password has been updated successfully.",
      });

      return { error: null };
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Password update failed",
        description: "An unexpected error occurred. Please try again.",
      });
      return { error: error as Error };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
  };
}
