import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";
import {
  registerFormSchema,
  RegisterFormValues,
} from "@/components/auth/RegisterFormSchema";

// Registration process steps
enum RegistrationStep {
  INITIAL = "initial",
  CREATING_ACCOUNT = "creating_account",
  WAITING_FOR_SESSION = "waiting_for_session",
  CREATING_ORGANIZATION = "creating_organization",
  FINALIZING = "finalizing",
  WAITING_FOR_PROFILE_REFRESH = "waiting_for_profile_refresh",
  COMPLETE = "complete",
  ERROR = "error",
}

export function useRegisterForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [showLoadingScreen, setShowLoadingScreen] = useState(false);
  const [currentStep, setCurrentStep] = useState<RegistrationStep>(
    RegistrationStep.INITIAL,
  );
  const [error, setError] = useState<string | null>(null);
  const { signUp, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Generate loading messages based on current step
  const loadingMessages = () => {
    switch (currentStep) {
      case RegistrationStep.CREATING_ACCOUNT:
        return ["Creating your account..."];
      case RegistrationStep.WAITING_FOR_SESSION:
        return ["Creating your account...", "Establishing your session..."];
      case RegistrationStep.CREATING_ORGANIZATION:
        return [
          "Creating your account...",
          "Establishing your session...",
          "Creating your organization...",
        ];
      case RegistrationStep.FINALIZING:
        return [
          "Creating your account...",
          "Establishing your session...",
          "Creating your organization...",
          "Finalizing setup...",
        ];
      case RegistrationStep.WAITING_FOR_PROFILE_REFRESH:
        return [
          "Creating your account...",
          "Establishing your session...",
          "Creating your organization...",
          "Finalizing setup...",
          "Loading your organization data...",
        ];
      case RegistrationStep.COMPLETE:
        return [
          "Creating your account...",
          "Establishing your session...",
          "Creating your organization...",
          "Finalizing setup...",
          "Loading your organization data...",
          "Preparing your onboarding experience...",
        ];
      case RegistrationStep.ERROR:
        return ["Error encountered", error || "Something went wrong"];
      default:
        return ["Processing..."];
    }
  };

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: "",
      password: "",
      organizationName: "",
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      // Start loading state and show full screen loader
      setIsLoading(true);
      setShowLoadingScreen(true);
      setCurrentStep(RegistrationStep.CREATING_ACCOUNT);

      console.log("Registration step: Creating account");

      // Step 1: Sign up the user
      const { error: signUpError } = await signUp(
        data.email,
        data.password,
        data.organizationName,
      );

      if (signUpError) {
        console.error("Registration error:", signUpError);
        setCurrentStep(RegistrationStep.ERROR);
        setError(signUpError.message);
        throw signUpError;
      }

      // Update step to waiting for session
      setCurrentStep(RegistrationStep.WAITING_FOR_SESSION);
      console.log("Registration step: Waiting for session");

      // Step 2: Wait for the auth session to be established
      let retries = 0;
      const maxRetries = 15;
      const retryInterval = 500; // ms

      const waitForSession = async (): Promise<{ session: Session }> => {
        const { data: session } = await supabase.auth.getSession();

        if (!session.session?.user) {
          if (retries >= maxRetries) {
            throw new Error(
              "Authentication session not found after multiple attempts",
            );
          }

          retries++;
          console.log(`Waiting for session, attempt ${retries}/${maxRetries}`);

          // Wait and try again
          return new Promise((resolve) => {
            setTimeout(async () => {
              const result = await waitForSession();
              resolve(result);
            }, retryInterval);
          });
        }

        return session;
      };

      // Wait for session to be established
      const session = await waitForSession();
      console.log(
        "Registration step: Session established successfully",
        session,
      );

      // Update step to creating organization
      setCurrentStep(RegistrationStep.CREATING_ORGANIZATION);
      console.log("Registration step: Creating organization");

      // Step 3: Create the organization (only if user doesn't already have one)
      // First check if user already has an organization (e.g., from OAuth triggers)
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("organization_id")
        .eq("id", session.session.user.id)
        .single();

      if (existingProfile?.organization_id) {
        console.log(
          "[Registration] User already has an organization:",
          existingProfile.organization_id,
        );
      } else {
        console.log("[Registration] Creating new organization...");
        const { error: orgError } = await supabase.rpc("create_organization", {
          org_name: data.organizationName,
          user_id: session.session.user.id,
        });

        if (orgError) {
          console.error("Organization creation error:", orgError);
          setCurrentStep(RegistrationStep.ERROR);
          setError(orgError.message);
          throw orgError;
        }
      }

      console.log("Registration step: Organization created successfully");

      // Step 4: Wait for organization to be accessible in the database
      setCurrentStep(RegistrationStep.FINALIZING);

      // Wait for organization to be properly created and accessible
      let orgRetries = 0;
      const maxOrgRetries = 10;
      const waitForOrganization = async (): Promise<boolean> => {
        console.log(
          `[Registration] Checking organization accessibility, attempt ${orgRetries + 1}/${maxOrgRetries}`,
        );

        try {
          // First, check if the profile exists and has an organization_id
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("id, organization_id")
            .eq("id", session.session.user.id)
            .single();

          if (profileError) {
            console.error("[Registration] Error fetching profile:", {
              code: profileError.code,
              message: profileError.message,
              details: profileError.details,
              hint: profileError.hint,
            });
            // If profile doesn't exist yet (PGRST116), continue waiting
            if (profileError.code === "PGRST116") {
              console.log(
                "[Registration] Profile not found yet, continuing to wait...",
              );
            } else if (profileError.code === "406") {
              console.log(
                "[Registration] 406 error - likely no rows found with .single(), continuing to wait...",
              );
            }
          } else if (profile && profile.organization_id) {
            // Now check if we can fetch the organization
            const { data: organization, error: orgError } = await supabase
              .from("organizations")
              .select("id, name")
              .eq("id", profile.organization_id)
              .single();

            if (!orgError && organization) {
              console.log(
                "[Registration] Organization is accessible:",
                organization,
              );
              return true;
            } else {
              console.log(
                "[Registration] Organization not accessible yet:",
                orgError,
              );
            }
          } else {
            console.log(
              "[Registration] Profile exists but no organization_id yet",
            );
          }
        } catch (error) {
          console.error(
            "[Registration] Unexpected error checking organization:",
            error,
          );
        }

        if (orgRetries >= maxOrgRetries) {
          console.error(
            "[Registration] Organization not accessible after maximum retries",
          );
          throw new Error(
            "Organization not accessible after creation. Please try refreshing the page.",
          );
        }

        orgRetries++;
        await new Promise((resolve) => setTimeout(resolve, 500));
        return waitForOrganization();
      };

      console.log(
        "[Registration] Waiting for organization to be accessible...",
      );
      await waitForOrganization();
      console.log("[Registration] Organization is now accessible");

      // Step 5: Refresh the AuthContext profile to ensure it has the latest data
      setCurrentStep(RegistrationStep.WAITING_FOR_PROFILE_REFRESH);
      console.log("[Registration] Refreshing profile in AuthContext...");

      // Force refresh the profile in AuthContext and wait for it
      await refreshProfile();

      // Wait a bit more to ensure the context state is updated
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Registration successfully completed
      setCurrentStep(RegistrationStep.COMPLETE);

      // Success notification
      toast({
        variant: "success",
        title: "Registration Successful",
        description:
          "Your account and organization have been created. Please check your email to verify your account.",
      });

      // Store the new user flag in sessionStorage for AuthContext to pick up
      // This ensures the redirect happens after the profile is fully loaded
      sessionStorage.setItem("pendingNewUserRedirect", "true");

      console.log(
        "Registration completed successfully. AuthContext will handle redirect once profile is loaded.",
      );

      // Navigate to home and let AuthContext handle the redirect logic
      // The AuthContext will detect the pendingNewUserRedirect flag and handle routing
      navigate("/", { replace: true });
    } catch (error: unknown) {
      console.error("Registration error:", error);
      setCurrentStep(RegistrationStep.ERROR);
      setError(
        error instanceof Error
          ? error.message
          : "An unexpected error occurred during registration",
      );

      toast({
        variant: "destructive",
        title: "Registration Failed",
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred during registration.",
      });
    } finally {
      // Always reset loading states regardless of success or error
      setIsLoading(false);
      setShowLoadingScreen(false);
    }
  };

  return {
    form,
    isLoading,
    showLoadingScreen,
    loadingMessages: loadingMessages(),
    currentStep,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
