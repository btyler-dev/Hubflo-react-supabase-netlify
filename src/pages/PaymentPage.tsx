import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate, useNavigate } from "react-router-dom";
import { Plan } from "@/types/supabase";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AvailablePlansTab from "@/components/pricing/AvailablePlansTab";
import PricingFAQ from "@/components/pricing/PricingFAQ";
import SpecialOfferBanner from "@/components/pricing/SpecialOfferBanner";
import { analytics } from "@/hooks/useAnalytics";

export default function PaymentPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const { user, organization, userProfile } = useAuth();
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

    // Track InitiateCheckout when payment page loads
    analytics.trackCheckoutInitiated({
      value: 90,
      currency: 'USD',
      content_ids: ['hubflo-subscription'],
      contents: [{ id: 'hubflo-subscription', quantity: 1 }],
      content_type: 'product',
      content_name: 'Hubflo AI Subscription',
      content_category: 'subscription',
      num_items: 1,
      // Enhanced user data
      email: user?.email || undefined,
      firstName: userProfile?.first_name || undefined,
      lastName: userProfile?.last_name || undefined,
      organizationName: organization?.name || undefined,
      organizationId: organization?.id || undefined,
      userId: user?.id || undefined,
    });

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
        },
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-t from-amber-100/30 via-amber-50/20 to-white relative overflow-hidden flex items-center justify-center">
        {/* Background elements */}
        <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-10 blur-2xl"></div>
        <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-10 blur-2xl"></div>

        {/* WhatsApp-style Background Pattern Overlay */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `url(${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
            backgroundSize: "97%",
            backgroundPosition: "center center",
            backgroundRepeat: "repeat",
            opacity: 0.02,
            zIndex: 1,
            pointerEvents: "none",
            filter: "sepia(0.3) saturate(0.8) hue-rotate(20deg)",
          }}
        />

        <Loader2 className="h-8 w-8 animate-spin relative z-10" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-t from-amber-100/30 via-amber-50/20 to-white relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute -left-16 -top-16 w-32 h-32 bg-gradient-to-t from-yellow-400 to-amber-300 rounded-full opacity-10 blur-2xl"></div>
      <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-full opacity-10 blur-2xl"></div>

      {/* WhatsApp-style Background Pattern Overlay */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/image_library/chat_backgrounds/Whatsapp-Style-Background.svg)`,
          backgroundSize: "97%",
          backgroundPosition: "center center",
          backgroundRepeat: "repeat",
          opacity: 0.02,
          zIndex: 1,
          pointerEvents: "none",
          filter: "sepia(0.3) saturate(0.8) hue-rotate(20deg)",
        }}
      />

      {/* Top Navbar */}
      <nav
        className="w-full h-16 flex items-center justify-center px-6 relative z-10"
        style={{ backgroundColor: "#060520" }}
      >
        <img
          src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/image_library/public_images/logo%20horizontal%20white%20agents.svg`}
          alt="Hubflo Logo"
          className="h-8 w-auto object-contain"
        />
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 max-w-7xl pb-24 pt-16 relative z-10">
        <div className="text-center mb-12 max-w-4xl mx-auto">
          <h1
            className="font-bold tracking-tight text-gray-900 mb-4"
            style={{ fontSize: "1.8rem", lineHeight: "1.1" }}
          >
            <span className="sm:text-[2.5rem]">
              ✨ The best return on investment <br />
              <span style={{ color: "#eab308" }}>
                you'll ever get for your business
              </span>
            </span>
          </h1>
          <p className="text-base text-gray-600">
            10x your workforce - Scale your business
          </p>
          <p className="text-base text-gray-600">
            You're almost ready to launch your AI agent. Choose your plan to get
            started.
          </p>
          
          {/* Scroll to Plans Button */}
          <div className="mt-8 mb-6">
            <Button
              onClick={() => {
                const plansSection = document.getElementById('plans-section');
                if (plansSection) {
                  plansSection.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              size="lg"
            >
              Unlock my AI team
            </Button>
          </div>
        </div>

        {/* Benefits Block */}
        <div className="max-w-4xl mx-auto mb-16 relative z-10">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
              {/* First Column - Animation */}
              <div className="flex items-center justify-center p-8">
                <img
                  src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/image_library/public_images/2%20agents%20animation%20gif.gif`}
                  alt="AI Agents Animation"
                  className="w-full h-auto max-w-sm"
                />
              </div>

              {/* Second Column - Benefits */}
              <div className="p-8 pb-12 flex flex-col justify-center">
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle
                      className="w-6 h-6 mt-1 flex-shrink-0"
                      style={{ color: "#eab308" }}
                    />
                    <div>
                      <h4 className="font-medium text-base mb-1 text-gray-900">
                        Bring in more qualified leads
                      </h4>
                      <p className="text-sm text-gray-600 font-normal leading-relaxed">
                        Agents engage instantly, day and night — qualifying
                        leads and booking calls on autopilot.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <CheckCircle
                      className="w-6 h-6 mt-1 flex-shrink-0"
                      style={{ color: "#eab308" }}
                    />
                    <div>
                      <h4 className="font-medium text-base mb-1 text-gray-900">
                        Save time on client support
                      </h4>
                      <p className="text-sm text-gray-600 font-normal leading-relaxed">
                        Agents handle up to 50% of client questions — fewer
                        calls and emails, more time for real work.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <CheckCircle
                      className="w-6 h-6 mt-1 flex-shrink-0"
                      style={{ color: "#eab308" }}
                    />
                    <div>
                      <h4 className="font-medium text-base mb-1 text-gray-900">
                        Improve your client experience
                      </h4>
                      <p className="text-sm text-gray-600 font-normal leading-relaxed">
                        Instant, helpful, and human-like interactions — every
                        time a lead or client reaches out.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div id="plans-section">
          <AvailablePlansTab
            plans={plans}
            organization={organization}
            processing={processing}
            onSubscribe={handleSubscribe}
            hideRedX={true}
            hiddenPlans={["business"]}
            showGuarantee={true}
            showDiscountPricing={true}
          />
        </div>

        {/* Testimonial Section */}
        <div className="max-w-4xl mx-auto mt-16 mb-16 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* First Testimonial - Lead Generation with Lexi */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-gray-100">
              {/* Quote Icon */}
              <div className="flex justify-start mb-6">
                <svg
                  className="w-10 h-10 text-gray-300"
                  fill="currentColor"
                  viewBox="0 0 32 32"
                >
                  <path d="M10 8c-3.314 0-6 2.686-6 6v10h8V14h-4c0-1.105.895-2 2-2V8zm12 0c-3.314 0-6 2.686-6 6v10h8V14h-4c0-1.105.895-2 2-2V8z" />
                </svg>
              </div>

              {/* Testimonial Text */}
              <blockquote>
                <p className="text-base sm:text-lg font-normal text-gray-900 leading-relaxed mb-6 italic">
                  "Setting up our AI employee Lexi was incredibly simple. She's
                  doing an amazing job engaging our website visitors and
                  qualifying leads automatically. I'd say we easily doubled the
                  number of qualified leads!"
                </p>

                {/* Author Info */}
                <div className="flex items-center gap-4">
                  {/* Profile Image */}
                  <img
                    src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/image_library/public_images/CleanShot%202025-06-04%20at%2000.55.16@2x.png`}
                    alt="Elena Chen"
                    className="w-12 h-12 rounded-full object-cover"
                  />

                  {/* Author Details */}
                  <div>
                    <div className="font-semibold text-gray-900 text-base">
                      Elena Chen
                    </div>
                    <div className="text-gray-600 text-sm">
                      Managing Director | GrowthState
                    </div>
                  </div>
                </div>
              </blockquote>
            </div>

            {/* Second Testimonial - Customer Support with Corey */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-gray-100">
              {/* Quote Icon */}
              <div className="flex justify-start mb-6">
                <svg
                  className="w-10 h-10 text-gray-300"
                  fill="currentColor"
                  viewBox="0 0 32 32"
                >
                  <path d="M10 8c-3.314 0-6 2.686-6 6v10h8V14h-4c0-1.105.895-2 2-2V8zm12 0c-3.314 0-6 2.686-6 6v10h8V14h-4c0-1.105.895-2 2-2V8z" />
                </svg>
              </div>

              {/* Testimonial Text */}
              <blockquote>
                <p className="text-base sm:text-lg font-normal text-gray-900 leading-relaxed mb-6 italic">
                  "Our AI agent has drastically reduced the number of calls,
                  texts, and emails we get from clients. He handles dozens of
                  interactions every week, and when something needs our
                  attention, he passes it along with all the context."
                </p>

                {/* Author Info */}
                <div className="flex items-center gap-4">
                  {/* Profile Image */}
                  <img
                    src={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/image_library/public_images/testimonial_3.png`}
                    alt="Chloe McDonell"
                    className="w-12 h-12 rounded-full object-cover"
                  />

                  {/* Author Details */}
                  <div>
                    <div className="font-semibold text-gray-900 text-base">
                      Chloe McDonell
                    </div>
                    <div className="text-gray-600 text-sm">
                      Owner | The Creative Crew
                    </div>
                  </div>
                </div>
              </blockquote>
            </div>
          </div>
        </div>

        <PricingFAQ />

        <div className="text-center mt-8">
          <p className="text-sm text-muted-foreground">
            You can upgrade or downgrade your plan at any time.
          </p>
        </div>
      </div>

      {/* Special Offer Banner */}
      <SpecialOfferBanner />
    </div>
  );
}
