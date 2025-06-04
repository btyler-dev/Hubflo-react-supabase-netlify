import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { UserPlus, Loader2 } from "lucide-react";
import { PasswordField } from "@/components/auth/PasswordField";
import { useRegisterForm } from "@/hooks/auth/useRegisterForm";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { useState, useEffect } from "react";

// Registration component
const Register = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showAdditionalFields, setShowAdditionalFields] = useState(false);
  const {
    form,
    isLoading,
    showLoadingScreen,
    loadingMessages,
    currentStep,
    onSubmit,
  } = useRegisterForm();

  // If user is already logged in but we're not in a loading state, redirect to home
  // This prevents interrupting the registration loading process
  useEffect(() => {
    if (user && !showLoadingScreen) {
      navigate("/", { replace: true });
    }
  }, [user, navigate, showLoadingScreen]);

  // Don't render the form if user is already logged in and we're not loading
  if (user && !showLoadingScreen) {
    return null;
  }

  const handleEmailChange = (e) => {
    const value = e.target.value;
    form.setValue("email", value);

    // Show additional fields once the user starts typing an email
    if (value.length > 0 && !showAdditionalFields) {
      setShowAdditionalFields(true);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Show loading overlay when processing registration */}
      {showLoadingScreen && (
        <FullScreenLoader
          isLoading={true}
          messages={loadingMessages}
          minDisplayTime={500}
        />
      )}

      {/* Full width banner without any margins */}
      <div className="w-full">
        <div className="bg-gradient-to-t from-amber-100 via-amber-50 to-white p-6 pb-0 flex flex-col justify-between max-h-[280px] overflow-hidden relative">
          <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-20 blur-2xl"></div>
          <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-20 blur-2xl"></div>

          {/* WhatsApp-style Background Pattern Overlay */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage: `url(https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
              backgroundSize: "cover",
              backgroundPosition: "center center",
              backgroundRepeat: "no-repeat",
              opacity: 0.06, // Much more subtle
              zIndex: 1,
              pointerEvents: "none",
              filter: "sepia(0.3) saturate(0.8) hue-rotate(20deg)", // More subtle tinting
            }}
          />

          <div className="flex justify-center relative z-10">
            <img
              src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/hubflo%20agents%20horizontal%20dark.svg"
              alt="Hubflo Agents Logo"
              className="h-[50px] w-auto"
            />
          </div>
          <div className="flex justify-center mt-4 relative z-10">
            <img
              src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/2%20agents%20animation%20gif.gif"
              alt="Hubflo Agents"
              className="w-[95%] max-w-[320px] h-auto mt-4"
            />
          </div>
        </div>
      </div>

      {/* Content section with proper padding */}
      <div className="flex-1 flex flex-col items-center p-4 pt-8">
        <div className="max-w-md w-full mx-auto pb-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold">Get started for free</h1>
            <p className="text-gray-600 mt-2 text-sm">
              You're just a few steps away from automating your work and growing
              your business with AI Agents.
            </p>
          </div>

          <div className="space-y-4 mb-6">
            <GoogleSignInButton buttonText="Sign up with Google" />
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-muted-foreground">OR</span>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700">Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="you@example.com"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleEmailChange(e);
                        }}
                        disabled={isLoading}
                        autoComplete="email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {showAdditionalFields && (
                <>
                  <FormField
                    control={form.control}
                    name="organizationName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700">
                          Organization Name
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Acme Inc."
                            {...field}
                            disabled={isLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <PasswordField
                    form={form}
                    name="password"
                    label="Password"
                    disabled={isLoading}
                  />
                </>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4" />
                    Get started
                  </span>
                )}
              </Button>

              <div className="text-xs text-gray-500 text-center mt-4">
                By signing up, you agree to our{" "}
                <a
                  href="https://www.hubflo.com/utility-pages/terms-of-service"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-gray-700 hover:underline"
                >
                  Terms of Service
                </a>{" "}
                and{" "}
                <a
                  href="https://www.hubflo.com/utility-pages/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-gray-700 hover:underline"
                >
                  Privacy Policy
                </a>
              </div>
            </form>
          </Form>

          <div className="mt-8 text-center">
            <div className="text-sm text-gray-600">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-[#ecb22d] hover:text-[#d9a429] hover:underline font-medium"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
