import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditCard, BarChart, Clock } from "lucide-react";
import AvailablePlansTab from "@/components/pricing/AvailablePlansTab";
import CurrentPlanUsageTab from "@/components/pricing/CurrentPlanUsageTab";
import PricingFAQ from "@/components/pricing/PricingFAQ";
import SettingsContentWrapper from "./SettingsContentWrapper";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";

interface Plan {
  id: string;
  name: string;
  description: string;
  monthly_price: number;
  yearly_price: number;
  features: any;
  max_agents: number;
  max_conversations_per_month: number;
  max_knowledge_items: number;
  is_popular: boolean;
  tier: string;
}

const SubscriptionSettingsContent = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const { organization } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data: plansData, error: plansError } = await supabase
          .from("plans")
          .select("*, plan_features!inner(*)")
          .eq("is_active", true)
          .order("monthly_price");

        if (plansError) throw plansError;

        // Transform the data to match our Plan type
        const plansWithFeatures = plansData.map((plan) => ({
          ...plan,
          features: plan.plan_features[0], // Since we use inner join, we know there's exactly one feature set per plan
        }));

        setPlans(plansWithFeatures);

        // Fetch current plan if organization has one
        if (organization?.plan_id) {
          const currentPlanData = plansWithFeatures.find(
            (plan) => plan.id === organization.plan_id
          );
          setCurrentPlan(currentPlanData || null);
        }
      } catch (error: any) {
        console.error("Error fetching plans:", error);
        toast({
          variant: "destructive",
          title: "Error loading plans",
          description: error.message,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, [organization, toast]);

  const handleSubscribe = async (planId: string) => {
    if (!organization?.id) {
      toast({
        variant: "destructive",
        title: "Organization not found",
        description: "Please try logging in again.",
      });
      return;
    }

    setProcessing(true);
    try {
      // Use Supabase Edge Function to handle Stripe logic securely
      const { data, error } = await supabase.functions.invoke(
        "create-stripe-checkout",
        {
          body: {
            organizationId: organization.id,
            planId,
          },
        },
      );
      if (error || !data?.url) {
        throw error || new Error("No session URL returned");
      }
      // Redirect to Stripe session URL
      window.location.href = data.url;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating subscription",
        description: error.message,
      });
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <SettingsContentWrapper title="Subscription & Usage">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-48 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </SettingsContentWrapper>
    );
  }

  // Debug: Add fallback if something goes wrong
  if (!plans || plans.length === 0) {
    return (
      <SettingsContentWrapper title="Subscription & Usage">
        <div className="text-center py-12">
          <p className="text-gray-500">No plans available at the moment.</p>
          <p className="text-sm text-gray-400 mt-2">
            {loading ? "Loading..." : "Please refresh the page to try again."}
          </p>
        </div>
      </SettingsContentWrapper>
    );
  }

  return (
    <SettingsContentWrapper 
      title="Subscription & Usage" 
      description="Manage your subscription plan and view usage details"
    >
      {organization?.subscription_status === "trialing" && organization?.trial_end && (
        <Alert className="mb-8">
          <Clock className="h-4 w-4" />
          <AlertTitle>Free Trial Active</AlertTitle>
          <AlertDescription>
            Your free trial will end in{" "}
            {Math.max(0, Math.ceil((new Date(organization.trial_end * 1000).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))}{" "}
            days. After the trial period ends, you'll need to select a plan to continue using all features.
          </AlertDescription>
        </Alert>
      )}
      <Tabs defaultValue="plans" className="w-full">
        <div className="mb-8">
          <TabsList>
            <TabsTrigger value="plans" className="flex items-center">
              <CreditCard className="h-4 w-4 mr-2" />
              Available Plans
            </TabsTrigger>
            {organization?.subscription_status === "active" &&
              currentPlan && (
                <TabsTrigger value="usage" className="flex items-center">
                  <BarChart className="h-4 w-4 mr-2" />
                  Current Plan & Usage
                </TabsTrigger>
              )}
          </TabsList>
        </div>

        <TabsContent value="plans">
          <AvailablePlansTab
            plans={plans}
            organization={organization}
            processing={processing}
            onSubscribe={handleSubscribe}
          />
        </TabsContent>

        {organization?.subscription_status === "active" && currentPlan && (
          <TabsContent value="usage">
            <CurrentPlanUsageTab
              currentPlan={currentPlan}
              organization={organization}
            />
          </TabsContent>
        )}
      </Tabs>

      <div className="mt-12">
        <PricingFAQ />
      </div>
    </SettingsContentWrapper>
  );
};

export default SubscriptionSettingsContent; 