import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { UserPlus, Loader2, Sparkles } from "lucide-react";
import { PasswordField } from "@/components/auth/PasswordField";
import { useRegisterForm } from "@/hooks/auth/useRegisterForm";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";
import GoogleSignInButton from "@/components/GoogleSignInButton";

// Registration component
const Register = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    form,
    isLoading,
    showLoadingScreen,
    loadingMessages,
    currentStep,
    onSubmit
  } = useRegisterForm();

  // If user is already logged in, redirect to home
  if (user) {
    navigate("/home", { replace: true });
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-t from-indigo-50 via-blue-50 to-white flex items-center justify-center p-4 overflow-hidden">
      {/* Show loading overlay when processing registration */}
      {showLoadingScreen && (
        <FullScreenLoader
          isLoading={true}
          messages={loadingMessages}
          minDisplayTime={500}
        />
      )}
      
      {/* Animated background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -left-16 top-20 w-64 h-64 bg-gradient-to-br from-amber-200 to-yellow-300 rounded-full opacity-20 blur-3xl"></div>
        <div className="absolute right-10 bottom-1/3 w-96 h-96 bg-gradient-to-tl from-amber-400 to-amber-200 rounded-full opacity-10 blur-3xl"></div>
        <div className="absolute left-1/3 bottom-0 w-72 h-72 bg-gradient-to-tr from-blue-200 to-cyan-200 rounded-full opacity-10 blur-3xl"></div>
      </div>

      {/* Main content container with 75% width and 80% height */}
      <div className="w-[75%] h-[80vh] flex rounded-3xl shadow-lg overflow-hidden z-10">
        {/* Left side with image and gradient background */}
        <div className="hidden md:block md:w-1/2 bg-gradient-to-t from-amber-100 via-amber-50 to-white p-8 relative">
          <div className="absolute inset-0 z-0 opacity-20">
            {/* Decorative grid pattern */}
            <div className="absolute inset-0" style={{ 
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)', 
              backgroundSize: '24px 24px' 
            }}></div>
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center h-full">
            <img 
              src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/success%20team.png" 
              alt="AI Team" 
              className="w-full max-w-md object-contain rounded-xl"
            />
            <div className="mt-8 text-center">
              <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-yellow-600">
                Build Your AI Team
              </h2>
              <p className="mt-2 text-slate-600 max-w-sm">
                Create your account to start building your own AI workforce that works 24/7
              </p>
            </div>
          </div>
        </div>

        {/* Right side with registration form and white background */}
        <div className="w-full md:w-1/2 flex items-center justify-center p-4 md:p-8 bg-white">
          <div className="w-full max-w-md">
            {/* Header */}
            <div className="text-center space-y-4 mb-8">
              <div className="flex items-center justify-center mb-4">
                <img 
                  src="https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/public_images/logo%20horizontal%20white%20agents.svg" 
                  alt="FirmAgent Logo" 
                  className="h-[50px] w-auto" 
                />
              </div>
              <h1 className="text-2xl font-bold">Create Account</h1>
              <p className="text-base text-slate-600">
                Get started with your AI agents in minutes
              </p>
            </div>
            
            {/* Google Sign In Button */}
            <div className="space-y-4 mb-6">
              <GoogleSignInButton />
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">
                    Or sign up with
                  </span>
                </div>
              </div>
            </div>
            
            {/* Form */}
            <Form {...form}>
              <form onSubmit={onSubmit} className="space-y-5">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700">Email</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="you@example.com"
                          className="bg-white/70"
                          {...field}
                          disabled={isLoading}
                          autoComplete="email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="organizationName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700">Organization Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Acme Inc."
                          className="bg-white/70"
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

                <div className="text-sm text-slate-500 text-center my-4">
                  By signing up, you agree to our {" "}
                  <a href="https://www.hubflo.com/utility-pages/terms-of-service" target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:text-amber-700 hover:underline">
                    Terms of Service
                  </a> and {" "}
                  <a href="https://www.hubflo.com/utility-pages/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:text-amber-700 hover:underline">
                    Privacy Policy
                  </a>
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4" />
                      Sign Up
                    </span>
                  )}
                </Button>
              </form>
            </Form>
            
            {/* Footer */}
            <div className="mt-8">
              <div className="text-center text-sm text-slate-600">
                Already have an account?{" "}
                <Link to="/login" className="text-amber-600 hover:text-amber-700 hover:underline font-medium">
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
