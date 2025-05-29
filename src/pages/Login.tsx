import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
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
import { LogIn, Loader2 } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordField } from "@/components/auth/PasswordField";
import GoogleSignInButton from "@/components/GoogleSignInButton";

const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
  rememberMe: z.boolean().default(true),
});

type LoginValues = z.infer<typeof loginSchema>;

const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Get the redirect path from location state, or default to "/"
  const from = location.state?.from?.pathname || "/";

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  // If user is already logged in, redirect to where they came from
  if (user) {
    navigate(from, { replace: true });
    return null;
  }

  const onSubmit = async (values: LoginValues) => {
    setIsLoading(true);

    try {
      const { error } = await signIn(
        values.email,
        values.password,
        values.rememberMe
      );

      if (!error) {
        // Don't redirect here - let AuthContext handle the redirect based on user state
        // The AuthContext will detect the SIGNED_IN event and redirect appropriately
        console.log('[Login] Sign in successful, letting AuthContext handle redirect');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Full width banner without any margins */}
      <div className="w-full">
        <div className="bg-gradient-to-t from-amber-100 via-amber-50 to-white p-6 pb-0 flex flex-col justify-between max-h-[280px] overflow-hidden relative">
          <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-20 blur-2xl"></div>
          <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-20 blur-2xl"></div>
          
          {/* WhatsApp-style Background Pattern Overlay */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage: `url(https://gvaimfxjrywshlnkxrbi.supabase.co/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
              backgroundSize: 'cover',
              backgroundPosition: 'center center',
              backgroundRepeat: 'no-repeat',
              opacity: 0.06, // Much more subtle
              zIndex: 1,
              pointerEvents: 'none',
              filter: 'sepia(0.3) saturate(0.8) hue-rotate(20deg)', // More subtle tinting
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
            <h1 className="text-2xl font-bold">Welcome back</h1>
            <p className="text-gray-600 mt-2 text-sm">
              Sign in to your account to access your AI Agents
            </p>
          </div>

          <div className="space-y-4 mb-6">
            <GoogleSignInButton buttonText="Sign in with Google" />
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-muted-foreground">
                  OR
                </span>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
            >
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
                        disabled={isLoading}
                        autoComplete="email"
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

              <div className="flex items-center justify-between">
                <FormField
                  control={form.control}
                  name="rememberMe"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal cursor-pointer text-gray-600">
                        Remember me
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <Link
                  to="/forgot-password"
                  className="text-sm text-[#ecb22d] hover:text-[#d9a429] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-1">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </span>
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-8 text-center">
            <div className="text-sm text-gray-600">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="text-[#ecb22d] hover:text-[#d9a429] hover:underline font-medium"
              >
                Sign up
              </Link>
            </div>
          </div>

          <div className="mt-8 text-center text-xs text-gray-500">
            By signing up, you agree to our{" "}
            <a href="https://www.hubflo.com/utility-pages/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-gray-700 hover:underline">Privacy Policy</a> and{" "}
            <a href="https://www.hubflo.com/utility-pages/terms-of-service" target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-gray-700 hover:underline">Terms of Service</a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
