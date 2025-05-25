import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { UserPlus, Loader2, Sparkles } from "lucide-react";
import { PasswordField } from "@/components/auth/PasswordField";
import { useRegisterForm } from "@/hooks/auth/useRegisterForm";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";

// Modern Registration component
const ModernRegister = () => {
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

  // If user is already logged in, redirect to onboarding
  if (user) {
    navigate("/user-onboarding", { replace: true });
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

      {/* Main content container with 75% width and height */}
      <div className="w-[75%] h-[75vh] bg-gradient-to-t from-amber-100/70 via-amber-50/60 to-white/90 backdrop-blur-sm rounded-3xl shadow-2xl flex overflow-hidden z-10">
        {/* Left side with image - hidden on small screens */}
        <div className="hidden md:flex md:w-1/2 bg-gradient-to-b from-indigo-900/5 to-indigo-900/30 items-center justify-center p-8 relative">
          <div className="absolute inset-0 z-0 opacity-20">
            {/* Decorative grid pattern */}
            <div className="absolute inset-0" style={{ 
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)', 
              backgroundSize: '24px 24px' 
            }}></div>
          </div>
          <div className="relative z-10 flex flex-col items-center">
            <img 
              src="/team-ai-headsets.png" 
              alt="AI Team" 
              className="w-full max-w-md object-contain rounded-xl shadow-lg"
              onError={(e) => {
                // Fallback if image doesn't load
                e.currentTarget.src = "/illustrations/team.png";
              }}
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

        {/* Right side with registration form */}
        <div className="w-full md:w-1/2 flex items-center justify-center p-4 md:p-8">
          <Card className="w-full max-w-md border-0 bg-white/70 backdrop-blur-sm shadow-xl">
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 mb-4">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
              <CardDescription className="text-base">
                Get started with your AI agents in minutes
              </CardDescription>
            </CardHeader>
            <CardContent>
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
                    <Link to="/terms" className="text-amber-600 hover:text-amber-700 hover:underline">
                      Terms of Service
                    </Link> and {" "}
                    <Link to="/privacy" className="text-amber-600 hover:text-amber-700 hover:underline">
                      Privacy Policy
                    </Link>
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
            </CardContent>
            <CardFooter className="flex flex-col space-y-2">
              <div className="text-center text-sm text-slate-600">
                Already have an account?{" "}
                <Link to="/modern-login" className="text-amber-600 hover:text-amber-700 hover:underline font-medium">
                  Sign in
                </Link>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ModernRegister; 