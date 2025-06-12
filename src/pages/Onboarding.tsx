import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  ChevronDown,
  Rocket,
  Palette,
  Users,
  Link,
  BookOpen,
  CreditCard,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getConsistentColor } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";

// Cache key for sessionStorage
const ONBOARDING_VISITED_KEY = 'onboarding_already_visited';
const ONBOARDING_CACHE_TIMEOUT = 30 * 60 * 1000; // 30 minutes

const OnboardingStep = ({
  title,
  description,
  icon,
  estimateMinutes,
  defaultOpen = false,
  children,
  iconColor = "bg-primary"
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  estimateMinutes: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
  iconColor?: string;
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  // Generate a consistent color based on the title
  const colorClass = getConsistentColor(title);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="mb-6">
      <Card className="bg-[#FAFBFC]">
        <CollapsibleTrigger asChild>
          <CardHeader className="flex flex-row items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-4">
              <div className={`flex items-center justify-center w-12 h-12 rounded-full ${colorClass} text-white`}>
                {icon}
              </div>
              <div className="text-left">
                <h4 className="text-base font-medium text-gray-800">{title}</h4>
                <CardDescription className="text-sm mt-1 text-gray-500">{description}</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">⏱️ {estimateMinutes} min</span>
              <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? "transform rotate-180" : ""}`} />
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-4 px-6">
            <div className="text-left">
              {children}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
};

const Onboarding = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { organization, user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [justRegistered, setJustRegistered] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Prepare loading messages for initial page load
  const [loadingMessages] = useState([
    "Welcome to Hubflo Agents ☺️",
    "Ready to hire your first AI employees?",
    "Preparing your AI workspace..."
  ]);

  // Helper function to check if we've recently visited the onboarding page
  const checkAlreadyVisited = (): boolean => {
    try {
      const visitedData = sessionStorage.getItem(ONBOARDING_VISITED_KEY);
      if (!visitedData) return false;

      const { timestamp } = JSON.parse(visitedData);
      // Check if the cached data is still valid (within 30 minutes)
      return Date.now() - timestamp < ONBOARDING_CACHE_TIMEOUT;
    } catch (error) {
      console.error('Error checking onboarding visited status:', error);
      return false;
    }
  };

  // Helper function to mark the onboarding page as visited
  const markAsVisited = (): void => {
    try {
      sessionStorage.setItem(
        ONBOARDING_VISITED_KEY,
        JSON.stringify({ timestamp: Date.now() })
      );
    } catch (error) {
      console.error('Error saving onboarding visited status:', error);
    }
  };

  // Handle welcome message and loading state
  useEffect(() => {
    // This helps prevent flashes during auth state changes
    const checkPageReady = async () => {
      // Check if we've already visited the page in this session
      const alreadyVisited = checkAlreadyVisited();

      // If we're still loading auth, wait
      if (authLoading) return;

      // If we have user data and all dependencies loaded, mark as ready
      if (user) {
        // If we've already visited this page, skip the loading screen
        if (alreadyVisited) {
          setPageReady(true);
          setInitialLoading(false);
        } else {
          // First time visiting, show loading screen briefly
          // Wait a moment to prevent layout shifts
          await new Promise(resolve => setTimeout(resolve, 500));
          setPageReady(true);
          setInitialLoading(false);

          // Mark this page as visited for future navigations
          markAsVisited();
        }

        // Show welcome message if redirected from registration
        if (location.state?.message) {
          toast({
            title: "Welcome!",
            description: location.state.message,
            duration: 5000,
          });

          setJustRegistered(true);

          // Clear location state to prevent showing message again on refresh
          window.history.replaceState({}, document.title);
        }
      } else {
        // No user, we'll let the ProtectedRoute handle redirection
        setInitialLoading(false);
      }
    };

    checkPageReady();
  }, [authLoading, user, location.state, toast]);

  // Show loader while checking auth and preparing page
  if (initialLoading) {
    return (
      <FullScreenLoader
        isLoading={true}
        messages={loadingMessages}
        minDisplayTime={1000}
      />
    );
  }

  // Once everything is ready, show the actual page
  return (
    <MainLayout>
      <div className="container max-w-4xl py-10 px-4 flex-1 overflow-auto">
        <div className="mb-8 text-left">
          <h1 className="text-3xl font-bold mb-2">
            Welcome to <span className="text-amber-500">FirmAgent</span>
          </h1>
          <p className="text-sm text-gray-500">
            Complete these steps to configure your AI agent and start engaging with your customers.
          </p>
        </div>

        <OnboardingStep
          title="Generate Setup with AI"
          description="Let our AI analyze your website and suggest the best configuration."
          icon={<Rocket className="h-6 w-6" />}
          estimateMinutes={1}
          defaultOpen={justRegistered || true}>
          <p className="text-muted-foreground">
            Go to the general setup page to configure your AI with website information.
          </p>
          <div className="mt-6">
            <Button onClick={() => navigate("/settings/general")} size="lg" className="justify-start">
              <Rocket className="mr-2 h-4 w-4" /> Go to General Setup
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep
          title="Select Your Plan"
          description="Choose the perfect plan for your business needs."
          icon={<CreditCard className="h-6 w-6" />}
          estimateMinutes={2}
          defaultOpen={justRegistered}
        >
          <p className="text-muted-foreground">
            Select a subscription plan that best fits your business requirements
            and budget.
          </p>
          <div className="mt-6">
            <Button
              onClick={() => navigate("/pricing")}
              size="lg"
              className="justify-start"
            >
              <CreditCard className="mr-2 h-4 w-4" /> View Pricing Plans
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep title="Setup Branding" description="Customize your agent's appearance to match your brand." icon={<Palette className="h-6 w-6" />} estimateMinutes={2}>
          <p className="text-muted-foreground">
            Upload your logo, banner, and set your brand colors to create a consistent experience.
          </p>
          <div className="mt-6">
            <Button onClick={() => navigate("/settings/appearance")} variant="outline" className="justify-start">
              <Palette className="mr-2 h-4 w-4" /> Customize Appearance
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep title="Create & Test Your Agent" description="Configure your AI agent's personality and knowledge base." icon={<Users className="h-6 w-6" />} estimateMinutes={3}>
          <p className="text-muted-foreground">
            Define how your agent interacts with users and test its responses before going live.
          </p>
          <div className="mt-6">
            <Button onClick={() => navigate("/agents")} variant="outline" className="justify-start">
              <Users className="mr-2 h-4 w-4" /> Go to Agents
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep title="Launch Your Agent" description="Add your agent to your website or share its unique link." icon={<Link className="h-6 w-6" />} estimateMinutes={2}>
          <p className="text-muted-foreground">
            Integrate your AI agent with your website using our embed code or share a direct link with your customers.
          </p>
        </OnboardingStep>

        <OnboardingStep title="Fine-tune Your Agents" description="Enhance your agents with rules and knowledge base entries." icon={<BookOpen className="h-6 w-6" />} estimateMinutes={5}>
          <p className="text-muted-foreground">
            Add rules to control agent behavior and knowledge base entries to improve responses.
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <Button onClick={() => navigate("/rules")} variant="outline" className="justify-start">
              <BookOpen className="mr-2 h-4 w-4" /> Manage Rules
            </Button>
            <Button onClick={() => navigate("/knowledge")} variant="outline" className="justify-start">
              <BookOpen className="mr-2 h-4 w-4" /> Knowledge Base
            </Button>
          </div>
        </OnboardingStep>

        <div className="text-left mt-12 mb-6">
          <Button onClick={() => navigate("/agents")} size="lg" className="justify-start">
            Skip Onboarding
          </Button>
        </div>
      </div>
    </MainLayout>
  );
};

export default Onboarding;
