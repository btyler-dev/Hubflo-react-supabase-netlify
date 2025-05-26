import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CreditCard, BarChart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Plan } from "@/types/supabase";
import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AvailablePlansTab from "@/components/pricing/AvailablePlansTab";
import CurrentPlanUsageTab from "@/components/pricing/CurrentPlanUsageTab";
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
      const stripe = new Stripe(import.meta.env.VITE_STRIPE_SECRET_KEY);
      // create customer if not exists (profiles table has email and organization_id) and update organization with stripe_customer_id
      if (!organization.stripe_customer_id) {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("email")
          .eq("organization_id", organization.id);
        if (profileError) throw profileError;
        const customer = await stripe.customers.create({
          email: profileData[0].email,
          name: `org-${organization.id}`,
          metadata: {
            organization_id: organization.id,
          },
        });
        organization.stripe_customer_id = customer.id;
        const { error: organizationError } = await supabase
          .from("organizations")
          .update({ stripe_customer_id: customer.id })
          .eq("id", organization.id);
        if (organizationError) throw organizationError;
      }

      // get price id with lookup from plans
      const prices = await stripe.prices.list({
        lookup_keys: [plans.find((p) => p.id === planId)?.stripe_price_id],
      });

      let session:
        | Stripe.Response<Stripe.BillingPortal.Session>
        | Stripe.Response<Stripe.Checkout.Session>;

      if (!organization.stripe_subscription_id) {
        // create subscription using checkout session and redirect to the session url and redirect to the pricing page again
        session = await stripe.checkout.sessions.create({
          customer: organization.stripe_customer_id,
          line_items: [
            {
              price: prices.data[0].id,
              quantity: 1,
            },
          ],
          success_url: `${window.location.origin}/pricing`,
          cancel_url: `${window.location.origin}/pricing`,
          mode: "subscription",
          allow_promotion_codes: true,
          subscription_data: {
            metadata: {
              organizationId: organization.id,
              planId: planId,
            },
          },
          payment_method_types: ["card"],
          billing_address_collection: "auto",
        });
      } else {
        // get subscription item id
        const subscriptionItem = await stripe.subscriptionItems.list({
          subscription: organization.stripe_subscription_id,
        });
        if (subscriptionItem.data.length === 0) {
          throw new Error("Subscription item not found");
        }
        // create customer portal configuration
        const configuration = await stripe.billingPortal.configurations.create({
          features: {
            subscription_update: {
              enabled: true,
              proration_behavior: "always_invoice",
              products: [
                {
                  product: prices.data[0].product as string,
                  prices: [prices.data[0].id],
                },
              ],
              default_allowed_updates: ["price"],
            },
            payment_method_update: {
              enabled: true,
            },
          },
        });
        // create billing portal session
        session = await stripe.billingPortal.sessions.create({
          customer: organization.stripe_customer_id,
          configuration: configuration.id,
          flow_data: {
            type: "subscription_update_confirm",
            subscription_update_confirm: {
              subscription: organization.stripe_subscription_id,
              items: [
                {
                  id: subscriptionItem.data[0].id,
                  quantity: 1,
                  price: prices.data[0].id,
                },
              ],
            },
            after_completion: {
              type: "redirect",
              redirect: {
                return_url: `${window.location.origin}/pricing`,
              },
            },
          },
        });
      }
      // redirect to the session url
      window.location.href = session.url;
      // Create or get Stripe customer
      // const { data: customerData, error: customerError } = await supabase.functions.invoke('create-stripe-customer', {
      //   body: { organizationId: organization.id }
      // });

      // if (customerError) throw customerError;

      // // Create Stripe checkout session
      // const { data: sessionData, error: sessionError } = await supabase.functions.invoke('create-stripe-checkout', {
      //   body: {
      //     organizationId: organization.id,
      //     planId,
      //     customerId: customerData.customerId
      //   }
      // });

      // if (sessionError) throw sessionError;

      // // Open Stripe Checkout in new tab
      // const checkoutWindow = window.open(sessionData.url, '_blank');
      // if (!checkoutWindow) {
      //   toast({
      //     variant: "destructive",
      //     title: "Popup blocked",
      //     description: "Please allow popups for this site to complete checkout."
      //   });
      // }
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
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </MainLayout>
    );
  }

  const currentPlan = organization?.plan_id
    ? plans.find((p) => p.id === organization.plan_id)
    : null;

  return (
    <MainLayout>
      <div className="container max-w-7xl py-12 px-4 sm:px-6 lg:px-8">
        {organization?.subscription_status === "canceled" && (
          <div className="mb-8 p-4 rounded-md bg-red-100 border border-red-300 text-red-800 text-center font-semibold text-lg">
            Your organization's subscription has been <span className="font-bold">canceled</span>. Access to the platform is restricted until you select a new plan below.
          </div>
        )}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            Choose Your Plan
          </h1>
          <p className="mt-4 text-xl text-gray-600">
            Select the perfect plan for your business needs
          </p>
        </div>

        <Tabs defaultValue="plans" className="w-full">
          <div className="flex justify-center mb-8">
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
      </div>
    </MainLayout>
  );
};

export default PricingPage;
