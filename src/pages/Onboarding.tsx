
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Rocket, Palette, Users, Link, ChevronDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const OnboardingStep = ({ 
  title, 
  description, 
  icon, 
  estimateMinutes, 
  defaultOpen = false,
  children 
}: { 
  title: string; 
  description: string; 
  icon: React.ReactNode; 
  estimateMinutes: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="mb-6">
      <Card className="border border-muted">
        <CollapsibleTrigger asChild>
          <CardHeader className="flex flex-row items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary">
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
    </Collapsible>
  );
};

const Onboarding = () => {
  const navigate = useNavigate();
  const { organization } = useAuth();
  const [website, setWebsite] = useState(organization?.website_url || "");

  return (
    <MainLayout>
      <div className="container max-w-4xl py-10 px-4">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold mb-4">Welcome to your AI Agent Platform</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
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
            <div>
              <label htmlFor="website" className="text-sm font-medium block mb-2">Your Website URL</label>
              <Input 
                id="website" 
                placeholder="https://yourwebsite.com" 
                value={website} 
                onChange={(e) => setWebsite(e.target.value)} 
                className="max-w-md" 
              />
            </div>
            <Button size="lg" className="mt-4">
              <Rocket className="mr-2 h-4 w-4" /> Launch AI Setup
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
            <div className="flex flex-wrap gap-4">
              <Button onClick={() => navigate("/agents")} variant="outline">
                <Link className="mr-2 h-4 w-4" /> Integration Options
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
    </MainLayout>
  );
};

export default Onboarding;
