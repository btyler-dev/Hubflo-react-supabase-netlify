import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import { Plan } from '@/types/supabase';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import AvailablePlansTab from '@/components/pricing/AvailablePlansTab';

export default function PaymentPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const { user, organization } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMountedRef = useRef(true);

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  useEffect(() => {
    // Set mounted flag
    isMountedRef.current = true;
    
    fetchPlans();
    
    // Cleanup function
    return () => {
      isMountedRef.current = false;
    };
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

      // Only update state if component is still mounted
      if (isMountedRef.current) {
        setPlans(plansWithFeatures);
      }
    } catch (error: any) {
      if (isMountedRef.current) {
        toast({
          variant: "destructive",
          title: "Error loading plans",
          description: error.message,
        });
      }
    } finally {
      // Only update state if component is still mounted
      if (isMountedRef.current) {
        setLoading(false);
      }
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
        }
      );
      
      // Check for both types of errors
      if (error) {
        throw error;
      }
      
      // Check for errors in the response data
      if (data?.error) {
        throw new Error(data.error);
      }
      
      if (!data?.url) {
        throw new Error("No session URL returned");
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

  const handleBack = () => {
    // Navigate back to onboarding
    navigate('/user-onboarding');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 relative">
      {/* Back button */}
      <div className="absolute top-6 left-6 z-20">
        <Button
          variant="outline"
          size="sm"
          onClick={handleBack}
          className="flex items-center gap-2 font-normal"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Onboarding
        </Button>
      </div>

      <div className="container mx-auto px-4 max-w-7xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold mb-2">🎉 Welcome to Hubflo!</h1>
          <p className="text-lg text-muted-foreground">
            You're almost ready to launch your AI agent. Choose your plan to get started.
          </p>
        </div>

        <AvailablePlansTab
          plans={plans}
          organization={organization}
          processing={processing}
          onSubscribe={handleSubscribe}
        />

        <div className="text-center mt-8">
          <p className="text-sm text-muted-foreground">
            You can upgrade or downgrade your plan at any time.
          </p>
        </div>
      </div>
    </div>
  );
} 