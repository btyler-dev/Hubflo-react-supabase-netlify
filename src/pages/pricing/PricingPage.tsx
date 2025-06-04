import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CreditCard, BarChart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Plan } from "@/types/supabase";
import MainLayout from "@/components/layout/MainLayout";
import PageHeader from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AvailablePlansTab from "@/components/pricing/AvailablePlansTab";
import CurrentPlanUsageTab from "@/components/pricing/CurrentPlanUsageTab";
import PricingFAQ from "@/components/pricing/PricingFAQ";
import Stripe from "stripe";

const PricingPage = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const { organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    fetchPlans();
  }, []);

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
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading plans",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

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
      <MainLayout>
        <PageHeader title="Pricing" />
        <div className="flex-1 overflow-auto">
          <div className="flex items-center justify-center min-h-full">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </div>
      </MainLayout>
    );
  }

  const currentPlan = organization?.plan_id
    ? plans.find((p) => p.id === organization.plan_id)
    : null;

  return (
    <MainLayout>
      <PageHeader title="Pricing" />

      <div className="flex-1 overflow-auto">
        <div className="container max-w-7xl py-12 px-4 sm:px-6 lg:px-8">
          {organization?.subscription_status === "canceled" && (
            <div className="mb-8 p-4 rounded-md bg-red-100 border border-red-300 text-red-800 text-center font-semibold text-lg">
              Your organization's subscription has been{" "}
              <span className="font-bold">canceled</span>. Access to the
              platform is restricted until you select a new plan below.
            </div>
          )}
          <div className="mb-12">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Manage your subscription
            </h1>
            <p className="mt-4 text-xl text-gray-600">
              Select the perfect plan for your business needs
            </p>
          </div>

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

          <PricingFAQ />
        </div>
      </div>
    </MainLayout>
  );
};

export default PricingPage;
