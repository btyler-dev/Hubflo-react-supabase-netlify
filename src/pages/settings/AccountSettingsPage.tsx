import { useAuth } from "@/contexts/AuthContext";
import SettingsLayout from "@/components/settings/SettingsLayout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Stripe from 'stripe';

// AccountSettingsPage: User account and subscription management
function AccountSettingsPage() {
  // Get user, profile, and organization info from auth context
  const { user, userProfile, organization } = useAuth();
  const { toast } = useToast();
  const [redirecting, setRedirecting] = useState(false);

  // State for all plans
  const [plans, setPlans] = useState<any[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);

  useEffect(() => {
    async function fetchPlans() {
      setPlansLoading(true);
      const { data, error } = await supabase
        .from("plans")
        .select("id, name")
        .eq("is_active", true);
      if (!error && data) {
        setPlans(data);
      }
      setPlansLoading(false);
    }
    fetchPlans();
  }, []);

  // Find the current plan name
  const planName = plans.find((p) => p.id === organization?.plan_id)?.name || (plansLoading ? "Loading..." : "Unknown Plan");

  // Handler for Manage Subscription button
  async function handleManageSubscription() {
    if (!organization?.stripe_customer_id) {
      toast({
        variant: "destructive",
        title: "No Stripe customer found",
        description: "Your organization does not have a Stripe customer ID. Please contact support."
      });
      return;
    }
    setRedirecting(true);
    try {
      // WARNING: Never expose your secret key in production! This is for development/internal use only.
      const stripe = new Stripe(import.meta.env.VITE_STRIPE_SECRET_KEY as string, {
        // @ts-ignore: For development only, ignore apiVersion type
        apiVersion: '2023-10-16' as any
      });
      const session = await stripe.billingPortal.sessions.create({
        customer: organization.stripe_customer_id,
        return_url: window.location.origin + '/settings/account'
      });
      window.location.href = session.url;
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: err.message || "Could not redirect to Stripe portal."
      });
    } finally {
      setRedirecting(false);
    }
  }

  return (
    // Main settings layout with page title
    <SettingsLayout title="Account Settings">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Account Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <span className="font-medium">Email:</span> {user?.email}
              </div>
              {/* Add more user info here as needed (e.g., name, profile fields) */}
            </div>
          </CardContent>
        </Card>

        {/* Subscription Management Card */}
        <Card>
          <CardHeader>
            <CardTitle>Subscription</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Current Plan:</div>
                <div>{planName}</div>
              </div>
              {/* Button to manage subscription in Stripe customer portal */}
              <Button
                variant="outline"
                onClick={handleManageSubscription}
                disabled={redirecting}
              >
                {redirecting ? "Redirecting..." : "Manage Subscription"}
              </Button>
            </div>
            {/* TODO: Implement subscription management logic */}
          </CardContent>
        </Card>
      </div>
    </SettingsLayout>
  );
}

export default AccountSettingsPage; 