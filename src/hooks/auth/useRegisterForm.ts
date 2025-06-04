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
  WAITING_FOR_AUTH_CONTEXT = "waiting_for_auth_context",
  PREPARING_ONBOARDING = "preparing_onboarding",
  TAKING_A_BREATH = "taking_a_breath",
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
  const {
    signUp,
    refreshProfile,
    user,
    organization,
    isLoading: authLoading,
  } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Generate loading messages based on current step
  const loadingMessages = () => {
    switch (currentStep) {
      case RegistrationStep.CREATING_ACCOUNT:
        return ["Creating your account..."];
      case RegistrationStep.WAITING_FOR_SESSION:
        return ["Setting up authentication..."];
      case RegistrationStep.CREATING_ORGANIZATION:
        return ["Creating your organization..."];
      case RegistrationStep.FINALIZING:
        return ["Finalizing setup..."];
      case RegistrationStep.WAITING_FOR_PROFILE_REFRESH:
        return ["Loading your profile..."];
      case RegistrationStep.WAITING_FOR_AUTH_CONTEXT:
        return ["Preparing your workspace..."];
      case RegistrationStep.PREPARING_ONBOARDING:
        return ["Almost ready..."];
      case RegistrationStep.TAKING_A_BREATH:
        return ["Getting ready..."];
      case RegistrationStep.ERROR:
        return ["Error encountered", error || "Something went wrong"];
      default:
        return ["Getting ready..."];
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

  // Function to wait for AuthContext to have all necessary data
  const waitForAuthContextData = async (
    expectedUserId: string,
  ): Promise<void> => {
    let retries = 0;
    const maxRetries = 20; // Wait up to 10 seconds
    const retryInterval = 500; // ms

    const checkAuthData = async (): Promise<boolean> => {
      console.log(
        `[Registration] Checking AuthContext data, attempt ${retries + 1}/${maxRetries}`,
        {
          hasUser: !!user,
          userId: user?.id,
          expectedUserId,
          hasOrganization: !!organization,
          organizationId: organization?.id,
          authLoading,
        },
      );

      // Check if we have the user and it matches the expected user
      if (!user || user.id !== expectedUserId) {
        console.log("[Registration] User not loaded in AuthContext yet");
        return false;
      }

      // Check if we have the organization
      if (!organization) {
        console.log(
          "[Registration] Organization not loaded in AuthContext yet",
        );
        return false;
      }

      // Check if AuthContext is still loading
      if (authLoading) {
        console.log("[Registration] AuthContext still loading");
        return false;
      }

      console.log("[Registration] AuthContext has all required data");
      return true;
    };

    while (retries < maxRetries) {
      if (await checkAuthData()) {
        return;
      }

      retries++;
      await new Promise((resolve) => setTimeout(resolve, retryInterval));
    }

    console.warn(
      "[Registration] AuthContext data not fully loaded after maximum retries, proceeding anyway",
    );
  };

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      // Mark registration as in progress to prevent AuthContext interference
      sessionStorage.setItem("registrationInProgress", "true");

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

      // Step 6: Wait for AuthContext to have all the data we need
      setCurrentStep(RegistrationStep.WAITING_FOR_AUTH_CONTEXT);
      console.log(
        "[Registration] Waiting for AuthContext to load user and organization...",
      );

      // Wait for AuthContext to have both user and organization loaded
      await waitForAuthContextData(session.session.user.id);

      // Step 7: Final preparation before navigation
      setCurrentStep(RegistrationStep.PREPARING_ONBOARDING);
      console.log("[Registration] Preparing for onboarding navigation...");

      // Give a brief moment for any final state updates
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Step 8: Take a breath - wait patiently after everything is loaded
      setCurrentStep(RegistrationStep.TAKING_A_BREATH);
      console.log(
        "[Registration] Everything is ready, taking a patient moment before redirecting...",
      );

      // Wait patiently for 2 seconds to let everything settle and show calm loading
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Step 9: Mark as complete
      setCurrentStep(RegistrationStep.COMPLETE);

      // Success notification
      toast({
        variant: "success",
        title: "Registration Successful",
        description:
          "Your account and organization have been created. Please check your email to verify your account.",
      });

      // Brief pause to show the success state
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Clear the registration in progress flag
      sessionStorage.removeItem("registrationInProgress");

      // Now navigate to onboarding - everything is ready
      console.log(
        "[Registration] All setup complete, navigating to onboarding",
      );
      navigate("/user-onboarding", {
        replace: true,
        state: {
          isNewUser: true,
          fromAuth: true,
          registrationCompleted: true,
        },
      });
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
      // Always reset loading states and clear the registration flag regardless of success or error
      sessionStorage.removeItem("registrationInProgress");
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
