
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { registerFormSchema, RegisterFormValues } from "@/components/auth/RegisterFormSchema";

export function useRegisterForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [showLoadingScreen, setShowLoadingScreen] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: "",
      password: "",
      organizationName: "",
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    try {
      // Step 1: Sign up the user
      const { error: signUpError } = await signUp(data.email, data.password);
      
      if (signUpError) {
        throw signUpError;
      }

      // Show loading screen while organization is being set up
      setShowLoadingScreen(true);

      // Step 2: Create the organization and link it to the user
      // Wait for the auth state to update
      setTimeout(async () => {
        try {
          const { data: session } = await supabase.auth.getSession();
          
          if (!session.session?.user) {
            throw new Error("Authentication session not found");
          }

          // Create organization using the RPC function
          const { error: orgError } = await supabase.rpc('create_organization', {
            org_name: data.organizationName,
            user_id: session.session.user.id
          });

          if (orgError) {
            console.error("Organization creation error:", orgError);
            throw orgError;
          }

          toast({
            variant: "success",
            title: "Registration Successful",
            description: "Your account and organization have been created. Please check your email to verify your account.",
          });

          // Redirect to onboarding page instead of login
          navigate("/onboarding", {
            state: { message: "Account created successfully! Please check your email to verify your account." }
          });
        } catch (error: any) {
          console.error("Organization setup error:", error);
          toast({
            variant: "destructive",
            title: "Organization Setup Failed",
            description: error.message || "Failed to set up your organization. Please try again later.",
          });
          setShowLoadingScreen(false);
        } finally {
          setIsLoading(false);
        }
      }, 500);
    } catch (error: any) {
      console.error("Registration error:", error);
      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: error.message || "An unexpected error occurred during registration.",
      });
      setIsLoading(false);
      setShowLoadingScreen(false);
    }
  };

  return {
    form,
    isLoading,
    showLoadingScreen,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
