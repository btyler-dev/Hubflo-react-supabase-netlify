
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { UserPlus } from "lucide-react";
import { PasswordField } from "@/components/auth/PasswordField";
import { useRegisterForm } from "@/hooks/auth/useRegisterForm";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";

const Register = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { form, isLoading, showLoadingScreen, onSubmit } = useRegisterForm();
  
  // If user is already logged in, redirect to dashboard
  if (user) {
    navigate("/dashboard", { replace: true });
    return null;
  }

  const loadingMessages = [
    "Creating your account...",
    "Setting up your organization...",
    "Configuring your workspace...",
    "Almost ready..."
  ];

  return (
    <div className="auth-container min-h-screen bg-background p-6 flex items-center justify-center">
      {showLoadingScreen ? (
        <FullScreenLoader 
          isOpen={showLoadingScreen} 
          onComplete={() => {}} 
          messages={loadingMessages}
        />
      ) : (
        <Card className="auth-card w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <img 
                src="/lovable-uploads/ffef15e9-1862-441f-ba9f-305f6d574a16.png" 
                alt="FirmAgent" 
                className="h-12 w-12"
              />
            </div>
            <CardTitle className="auth-title text-2xl font-bold">Let's Get Started</CardTitle>
            <CardDescription className="auth-subtitle">
              Sign up to get started with FirmAgent
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={onSubmit} className="auth-form space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="you@example.com" 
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
                      <FormLabel>Organization Name</FormLabel>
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
                
                <div className="text-sm text-muted-foreground text-center mt-4">
                  By signing up, you agree to our <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link> and <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
                </div>
                
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <span className="flex items-center gap-1">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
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
            <div className="text-center text-sm">
              Already have an account?{" "}
              <Link to="/login" className="auth-link text-primary hover:underline">
                Sign in
              </Link>
            </div>
          </CardFooter>
        </Card>
      )}
    </div>
  );
};

export default Register;
