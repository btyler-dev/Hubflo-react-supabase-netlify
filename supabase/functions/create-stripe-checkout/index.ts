import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import Stripe from "https://esm.sh/stripe@12.0.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient(),
});
const supabaseClient = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

// Smart domain configuration - prevents open redirect attacks
// Automatically detects environment and uses appropriate domain
const getRedirectDomain = () => {
  // Check if explicitly set via environment variable
  const explicitDomain = Deno.env.get("ALLOWED_REDIRECT_DOMAIN");
  if (explicitDomain) {
    console.log(`🔧 Using explicit redirect domain: ${explicitDomain}`);
    return explicitDomain;
  }

  // Detect environment based on Supabase URL
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  
  // Local development detection
  if (supabaseUrl.includes("localhost") || supabaseUrl.includes("127.0.0.1")) {
    console.log("🏠 Local development detected, using localhost:3000");
    return "http://localhost:3000";
  }
  
  // Staging environment detection (if you have staging)
  if (supabaseUrl.includes("staging")) {
    console.log("🧪 Staging environment detected");
    return "https://staging.hubflo.ai"; // Adjust if you have staging
  }
  
  // Production environment (default)
  console.log("🚀 Production environment detected, using app.hubflo.ai");
  return "https://app.hubflo.ai";
};

const redirectDomain = getRedirectDomain();

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }
  try {
    const { organizationId, planId } = await req.json();
    if (!organizationId || !planId) {
      return new Response(
        JSON.stringify({
          error: "Organization ID and Plan ID are required",
        }),
        {
          status: 400,
          headers: corsHeaders,
        }
      );
    }
    // Get organization details
    const { data: organization, error: orgError } = await supabaseClient
      .from("organizations")
      .select("id, stripe_customer_id, stripe_subscription_id")
      .eq("id", organizationId)
      .single();
    if (orgError || !organization) throw orgError || new Error("Organization not found");

    // Get plan details
    const { data: plan, error: planError } = await supabaseClient
      .from("plans")
      .select("stripe_price_id")
      .eq("id", planId)
      .single();
    if (planError || !plan) throw planError || new Error("Plan not found");

    // Create Stripe customer if not exists
    let stripeCustomerId = organization.stripe_customer_id;
    if (!stripeCustomerId) {
      // Get profile email
      const { data: profileData, error: profileError } = await supabaseClient
        .from("profiles")
        .select("email")
        .eq("organization_id", organizationId);
      if (profileError || !profileData || !profileData[0]) throw profileError || new Error("Profile not found");
      const customer = await stripe.customers.create({
        email: profileData[0].email,
        name: `org-${organizationId}`,
        metadata: {
          organization_id: organizationId,
        },
      });
      stripeCustomerId = customer.id;
      // Update organization with new customer id
      const { error: updateOrgError } = await supabaseClient
        .from("organizations")
        .update({ stripe_customer_id: customer.id })
        .eq("id", organizationId);
      if (updateOrgError) throw updateOrgError;
    }

    // Get Stripe price
    const prices = await stripe.prices.list({
      lookup_keys: [plan.stripe_price_id],
    });
    if (!prices.data.length) throw new Error("Stripe price not found");

    let session;
    if (!organization.stripe_subscription_id) {
      // No subscription: create checkout session
      session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        line_items: [
          {
            price: prices.data[0].id,
            quantity: 1,
          },
        ],
        success_url: `${redirectDomain}/thank-you`,
        cancel_url: `${redirectDomain}/payment`,
        mode: "subscription",
        allow_promotion_codes: true,
        subscription_data: {
          metadata: {
            organizationId: organizationId,
            planId: planId,
          },
        },
        payment_method_types: ["card"],
        billing_address_collection: "auto",
      });
    } else {
      // Subscription exists: create billing portal session with configuration and flow_data
      // Get subscription item id
      const subscriptionItem = await stripe.subscriptionItems.list({
        subscription: organization.stripe_subscription_id,
      });
      if (!subscriptionItem.data.length) throw new Error("Subscription item not found");
      // Create customer portal configuration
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
      // Create billing portal session
      session = await stripe.billingPortal.sessions.create({
        customer: stripeCustomerId,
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
              return_url: `${redirectDomain}/thank-you`,
            },
          },
        },
      });
    }
    return new Response(
      JSON.stringify({ url: session.url }),
      {
        status: 200,
        headers: corsHeaders,
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: corsHeaders,
      }
    );
  }
});
