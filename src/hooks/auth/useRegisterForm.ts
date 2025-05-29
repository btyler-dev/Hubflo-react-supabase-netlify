import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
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
  COMPLETE = "complete",
  ERROR = "error",
}

export function useRegisterForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [showLoadingScreen, setShowLoadingScreen] = useState(false);
  const [currentStep, setCurrentStep] = useState<RegistrationStep>(
    RegistrationStep.INITIAL
  );
  const [error, setError] = useState<string | null>(null);
  const { signUp, user } = useAuth();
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
      case RegistrationStep.COMPLETE:
        return [
          "Creating your account...",
          "Establishing your session...",
          "Creating your organization...",
          "Finalizing setup...",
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
        data.organizationName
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

      const waitForSession = async (): Promise<any> => {
        const { data: session } = await supabase.auth.getSession();

        if (!session.session?.user) {
          if (retries >= maxRetries) {
            throw new Error(
              "Authentication session not found after multiple attempts"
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
        session
      );

      // Update step to creating organization
      setCurrentStep(RegistrationStep.CREATING_ORGANIZATION);
      console.log("Registration step: Creating organization");

      // Step 3: Create the organization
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

      console.log("Registration step: Organization created successfully");

      // Step 4: Wait for organization to be accessible in the database
      setCurrentStep(RegistrationStep.FINALIZING);

      // Wait for organization to be properly created and accessible
      let orgRetries = 0;
      const maxOrgRetries = 10;
      const waitForOrganization = async (): Promise<boolean> => {
        console.log(`[Registration] Checking organization accessibility, attempt ${orgRetries + 1}/${maxOrgRetries}`);
        
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*, organizations(*)')
          .eq('id', session.session.user.id)
          .single();

        if (error) {
          console.error('[Registration] Error checking profile:', error);
        }

        if (profile?.organizations) {
          console.log('[Registration] Organization is accessible:', profile.organizations);
          return true;
        }

        if (orgRetries >= maxOrgRetries) {
          console.error('[Registration] Organization not accessible after maximum retries');
          throw new Error("Organization not accessible after creation. Please try refreshing the page.");
        }

        orgRetries++;
        await new Promise(resolve => setTimeout(resolve, 500));
        return waitForOrganization();
      };

      console.log('[Registration] Waiting for organization to be accessible...');
      await waitForOrganization();
      console.log('[Registration] Organization is now accessible');

      // Wait a brief moment to ensure all operations complete and state is updated
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Registration successfully completed
      setCurrentStep(RegistrationStep.COMPLETE);

      // Success notification
      toast({
        variant: "success",
        title: "Registration Successful",
        description:
          "Your account and organization have been created. Please check your email to verify your account.",
      });

      // Keep the loading screen active for a smooth transition to onboarding
      console.log("Registration complete. Letting AuthContext handle redirect.");
      
      // Signal to AuthContext that this is a new user without redirecting
      // Use replaceState to set the isNewUser flag for AuthContext to detect
      window.history.replaceState(
        { 
          isNewUser: true,
          message: "Account created successfully! Please check your email to verify your account and select a plan to get started."
        }, 
        '', 
        window.location.pathname
      );
      
      // Don't redirect here - let AuthContext handle the redirect based on user state
      // The AuthContext will detect the SIGNED_IN event and isNewUser state from location
      // The loading screen will remain active until AuthContext redirects appropriately
    } catch (error: any) {
      console.error("Registration error:", error);
      setCurrentStep(RegistrationStep.ERROR);
      setError(
        error.message || "An unexpected error occurred during registration"
      );

      toast({
        variant: "destructive",
        title: "Registration Failed",
        description:
          error.message || "An unexpected error occurred during registration.",
      });
    } finally {
      // Only hide loading screen on error - for successful registration, 
      // keep it active until navigation to onboarding is complete
      if (currentStep === RegistrationStep.ERROR) {
        setIsLoading(false);
        setShowLoadingScreen(false);
      }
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
