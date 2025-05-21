import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Mail, Loader2, KeyRound } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
});

type FormValues = z.infer<typeof formSchema>;

const ForgotPassword = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);
  const { resetPassword } = useAuth();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);
    try {
      const { error } = await resetPassword(data.email);
      if (!error) {
        setIsEmailSent(true);
        form.reset();
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-t from-indigo-50 via-blue-50 to-white flex items-center justify-center p-4 overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -left-16 top-20 w-64 h-64 bg-gradient-to-br from-amber-200 to-yellow-300 rounded-full opacity-20 blur-3xl"></div>
        <div className="absolute right-10 bottom-1/3 w-96 h-96 bg-gradient-to-tl from-amber-400 to-amber-200 rounded-full opacity-10 blur-3xl"></div>
        <div className="absolute left-1/3 bottom-0 w-72 h-72 bg-gradient-to-tr from-blue-200 to-cyan-200 rounded-full opacity-10 blur-3xl"></div>
      </div>

      {/* Main content container with 75% width and height */}
      <div className="w-[75%] h-[75vh] flex rounded-3xl shadow-lg overflow-hidden z-10">
        {/* Left side with decorative elements and gradient background */}
        <div className="hidden md:block md:w-1/2 bg-gradient-to-t from-amber-100 via-amber-50 to-white p-8 relative">
          <div className="absolute inset-0 z-0 opacity-20">
            {/* Decorative grid pattern */}
            <div className="absolute inset-0" style={{ 
              backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)', 
              backgroundSize: '24px 24px' 
            }}></div>
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center h-full">
            <div className="h-52 w-52 flex items-center justify-center rounded-full bg-gradient-to-r from-amber-300/30 to-yellow-500/30 mb-6">
              <KeyRound className="h-24 w-24 text-amber-500/80" />
            </div>
            <div className="mt-8 text-center">
              <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-yellow-600">
                Password Recovery
              </h2>
              <p className="mt-2 text-slate-600 max-w-sm">
                We'll send you a secure link to reset your password and get back to your AI team
              </p>
            </div>
          </div>
        </div>

        {/* Right side with form and white background */}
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
              <h1 className="text-2xl font-bold">Reset Password</h1>
              <p className="text-base text-slate-600">
                Enter your email to receive a password reset link
              </p>
            </div>
            
            {/* Success message */}
            {isEmailSent && (
              <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
                <AlertDescription className="text-center">
                  If an account exists with this email, you will receive a password reset link shortly.
                </AlertDescription>
              </Alert>
            )}
            
            {/* Form */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700">Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="you@example.com" 
                          type="email"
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
                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Send Reset Link
                    </span>
                  )}
                </Button>
              </form>
            </Form>
            
            {/* Footer */}
            <div className="mt-8">
              <div className="text-center text-sm text-slate-600">
                Remember your password?{" "}
                <Link to="/login" className="text-amber-600 hover:text-amber-700 hover:underline font-medium">
                  Back to login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
