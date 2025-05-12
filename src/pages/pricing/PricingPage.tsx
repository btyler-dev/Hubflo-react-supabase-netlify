import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Plan, PlanFeatures } from '@/types/supabase';

const PricingPage = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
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
        .from('plans')
        .select('*, plan_features!inner(*)')
        .eq('is_active', true)
        .order('monthly_price');

      if (plansError) throw plansError;

      // Transform the data to match our Plan type
      const plansWithFeatures = plansData.map(plan => ({
        ...plan,
        features: plan.plan_features[0] as PlanFeatures // Since we use inner join, we know there's exactly one feature set per plan
      }));

      setPlans(plansWithFeatures);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading plans",
        description: error.message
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
        description: "Please try logging in again."
      });
      return;
    }

    setProcessing(true);
    try {
      // Create or get Stripe customer
      const { data: customerData, error: customerError } = await supabase.functions.invoke('create-stripe-customer', {
        body: { organizationId: organization.id }
      });

      if (customerError) throw customerError;

      // Create Stripe checkout session
      const { data: sessionData, error: sessionError } = await supabase.functions.invoke('create-stripe-checkout', {
        body: {
          organizationId: organization.id,
          planId,
          customerId: customerData.customerId
        }
      });

      if (sessionError) throw sessionError;

      // Redirect to Stripe Checkout
      window.location.href = sessionData.url;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating subscription",
        description: error.message
      });
    } finally {
      setProcessing(false);
    }
  };

  const formatFeature = (feature: any) => {
    if (typeof feature === 'boolean') {
      return feature ? '✓' : '✗';
    }
    if (feature === null) {
      return 'Unlimited';
    }
    return feature.toString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container max-w-7xl py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          Choose Your Plan
        </h1>
        <p className="mt-4 text-xl text-gray-600">
          Select the perfect plan for your business needs
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className={`flex flex-col ${
              selectedPlan === plan.id ? 'ring-2 ring-primary' : ''
            }`}
          >
            <CardHeader>
              <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
              <div className="mt-4 flex items-baseline">
                <span className="text-4xl font-bold tracking-tight">${plan.monthly_price}</span>
                <span className="ml-1 text-xl text-gray-500">/month</span>
              </div>
              <CardDescription className="mt-4">{plan.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
              <ul className="space-y-4">
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>
                    {plan.features.max_active_agents === null
                      ? 'Unlimited'
                      : `${plan.features.max_active_agents}`} Active Agents
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>
                    {plan.features.max_conversations_per_month.toLocaleString()} Conversations/Month
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>
                    {plan.features.max_knowledge_items === null
                      ? 'Unlimited'
                      : `${plan.features.max_knowledge_items}`} Knowledge Items
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>
                    {plan.features.max_files === null
                      ? 'Unlimited'
                      : `${plan.features.max_files}`} Files
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                  <span>{plan.features.max_storage_mb}MB Storage</span>
                </li>
                {plan.features.can_human_escalation && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Human Escalation</span>
                  </li>
                )}
                {plan.features.can_web_search && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Web Search</span>
                  </li>
                )}
                {plan.features.can_collect_files && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>File Collection</span>
                  </li>
                )}
                {plan.features.can_collect_phone && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Phone Collection</span>
                  </li>
                )}
                {plan.features.can_multi_language && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Multi-language Support</span>
                  </li>
                )}
                {plan.features.can_remove_powered_by && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Remove Branding</span>
                  </li>
                )}
                {plan.features.can_custom_domain && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Custom Domain</span>
                  </li>
                )}
                {plan.features.has_custom_onboarding && (
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    <span>Custom Onboarding</span>
                  </li>
                )}
              </ul>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                size="lg"
                onClick={() => handleSubscribe(plan.id)}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Subscribe'
                )}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default PricingPage; 