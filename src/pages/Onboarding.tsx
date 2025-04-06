
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, Rocket, Palette, Users, Link, BookOpen } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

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
  
  // Generate a random color for the icon background
  const iconColors = [
    "bg-blue-500",
    "bg-green-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-indigo-500",
    "bg-rose-500",
    "bg-amber-500",
    "bg-emerald-500"
  ];
  
  const randomColor = iconColors[Math.floor(Math.random() * iconColors.length)];
  
  return <Collapsible open={isOpen} onOpenChange={setIsOpen} className="mb-6">
      <Card className="bg-[#FAFBFC]">
        <CollapsibleTrigger asChild>
          <CardHeader className="flex flex-row items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-4">
              <div className={`flex items-center justify-center w-12 h-12 rounded-full ${randomColor} text-white`}>
                {icon}
              </div>
              <div>
                <CardTitle className="text-xl">{title}</CardTitle>
                <CardDescription className="text-base mt-1">{description}</CardDescription>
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
            {children}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>;
};

const Onboarding = () => {
  const navigate = useNavigate();
  const { organization } = useAuth();

  return <MainLayout>
      <div className="container max-w-4xl py-10 px-4 min-h-0 overflow-auto">
        <div className="mb-12">
          <h1 className="text-3xl font-bold mb-4 text-left">Welcome to FirmAgent</h1>
          <p className="text-lg text-muted-foreground text-left">
            Complete these steps to configure your AI agent and start engaging with your customers.
          </p>
        </div>

        <OnboardingStep 
          title="Generate Setup with AI" 
          description="Let our AI analyze your website and suggest the best configuration." 
          icon={<Rocket className="h-6 w-6" />} 
          estimateMinutes={1} 
          defaultOpen={true}
        >
          <div className="space-y-6">
            <p className="text-muted-foreground">
              Go to the general setup page to configure your AI with website information.
            </p>
            <Button 
              onClick={() => navigate("/settings/general")} 
              size="lg"
            >
              <Rocket className="mr-2 h-4 w-4" /> Go to General Setup
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep 
          title="Setup Branding" 
          description="Customize your agent's appearance to match your brand." 
          icon={<Palette className="h-6 w-6" />} 
          estimateMinutes={2}
        >
          <div className="space-y-6">
            <p className="text-muted-foreground">
              Upload your logo, banner, and set your brand colors to create a consistent experience.
            </p>
            <Button onClick={() => navigate("/settings/appearance")} variant="outline">
              <Palette className="mr-2 h-4 w-4" /> Customize Appearance
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep 
          title="Create & Test Your Agent" 
          description="Configure your AI agent's personality and knowledge base." 
          icon={<Users className="h-6 w-6" />} 
          estimateMinutes={3}
        >
          <div className="space-y-6">
            <p className="text-muted-foreground">
              Define how your agent interacts with users and test its responses before going live.
            </p>
            <Button onClick={() => navigate("/agents")} variant="outline">
              <Users className="mr-2 h-4 w-4" /> Go to Agents
            </Button>
          </div>
        </OnboardingStep>

        <OnboardingStep 
          title="Launch Your Agent" 
          description="Add your agent to your website or share its unique link." 
          icon={<Link className="h-6 w-6" />} 
          estimateMinutes={2}
        >
          <div className="space-y-6">
            <p className="text-muted-foreground">
              Integrate your AI agent with your website using our embed code or share a direct link with your customers.
            </p>
          </div>
        </OnboardingStep>
        
        <OnboardingStep 
          title="Fine-tune Your Agents" 
          description="Enhance your agents with rules and knowledge base entries." 
          icon={<BookOpen className="h-6 w-6" />} 
          estimateMinutes={5}
        >
          <div className="space-y-6">
            <p className="text-muted-foreground">
              Add rules to control agent behavior and knowledge base entries to improve responses.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button onClick={() => navigate("/rules")} variant="outline">
                <BookOpen className="mr-2 h-4 w-4" /> Manage Rules
              </Button>
              <Button onClick={() => navigate("/knowledge")} variant="outline">
                <BookOpen className="mr-2 h-4 w-4" /> Knowledge Base
              </Button>
            </div>
          </div>
        </OnboardingStep>

        <div className="text-center mt-12">
          <Button onClick={() => navigate("/agents")} size="lg">
            Skip Onboarding
          </Button>
        </div>
      </div>
    </MainLayout>;
};

export default Onboarding;
