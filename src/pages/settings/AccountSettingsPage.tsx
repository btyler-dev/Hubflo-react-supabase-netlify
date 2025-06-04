import { useAuth } from "@/contexts/AuthContext";
import SettingsLayout from "@/components/settings/SettingsLayout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import ProfileForm from "@/components/settings/ProfileForm";
import { useNavigate } from "react-router-dom";

interface Plan {
  id: string;
  name: string;
}

// AccountSettingsPage: User account and subscription management
function AccountSettingsPage() {
  // Get user, profile, and organization info from auth context
  const { user, userProfile, organization } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch subscription and plan information
  useEffect(() => {
    async function fetchSubscriptionInfo() {
      if (!organization?.id) return;

      try {
        // Fetch available plans
        const { data: plansData, error: plansError } = await supabase
          .from("subscription_plans")
          .select("*")
          .eq("is_active", true);

        if (plansError) throw plansError;
        setPlans(plansData || []);

        // Fetch current subscription
        const { data: subscriptionData, error: subscriptionError } =
          await supabase
            .from("subscriptions")
            .select(`
              *,
              subscription_plans (*)
            `)
            .eq("organization_id", organization.id)
            .eq("status", "active")
            .single();

        if (subscriptionError && subscriptionError.code !== "PGRST116") {
          // PGRST116 is "not found" - user might not have an active subscription
          throw subscriptionError;
        }

        if (subscriptionData?.subscription_plans) {
          setCurrentPlan(subscriptionData.subscription_plans as Plan);
        }
      } catch (error) {
        console.error("Error fetching subscription info:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load subscription information",
        });
      } finally {
        setIsLoading(false);
      }
    }

    fetchSubscriptionInfo();
  }, [organization?.id, toast]);

  const handleManageSubscription = async () => {
    if (!organization?.id) return;

    try {
      // Get user's JWT token for authentication
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !session) {
        throw new Error("Authentication required");
      }

      // Call the edge function to create a billing portal session
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-billing-portal`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            organizationId: organization.id,
            returnUrl: window.location.href,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create billing portal session");
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error("Error opening billing portal:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to open billing portal. Please try again.",
      });
    }
  };

  const handleViewPlans = () => {
    navigate("/pricing");
  };

  if (!user || !organization) {
    return (
      <SettingsLayout title="Account Settings">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading account information...</p>
          </div>
        </div>
      </SettingsLayout>
    );
  }

  return (
    <SettingsLayout title="Account Settings">
      <div className="space-y-6">
        {/* Profile Section */}
        <ProfileForm />

        {/* Subscription Section */}
        <Card>
          <CardHeader>
            <CardTitle>My Subscription</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Current Plan</p>
                    <p className="font-medium">
                      {currentPlan ? currentPlan.name : "No active subscription"}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <Button onClick={handleViewPlans} variant="outline">
                    View Plans
                  </Button>
                  <Button onClick={handleManageSubscription}>
                    Manage Subscription
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SettingsLayout>
  );
}

export default AccountSettingsPage;
