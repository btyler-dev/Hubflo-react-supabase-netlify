import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import Stripe from "https://esm.sh/stripe@12.0.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }

  const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_TEST_SECRET_KEY") || "";
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
  const SUPABASE_SERVICE_ROLE_KEY =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const STRIPE_COUPON_ID = Deno.env.get("STRIPE_TEST_COUPON_ID") || "";

  // Check required environment variables and notify which are missing
  const missingVars: string[] = [];
  if (!STRIPE_SECRET_KEY) missingVars.push("STRIPE_SECRET_KEY");
  if (!SUPABASE_URL) missingVars.push("SUPABASE_URL");
  if (!SUPABASE_SERVICE_ROLE_KEY) missingVars.push("SUPABASE_SERVICE_ROLE_KEY");
  // STRIPE_COUPON_ID is optional, only required if you want to apply a coupon
  if (missingVars.length > 0) {
    return errorResponse({
      fileName: "create-stripe-checkout/index.ts",
      functionName: "handler",
      status: 500,
      message: `Missing required environment variable(s): ${missingVars.join(", ")}`,
    });
  }

  const stripe = new Stripe(STRIPE_SECRET_KEY, {
    apiVersion: "2023-10-16",
    httpClient: Stripe.createFetchHttpClient(),
  });
  const supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    const { organizationId, planId } = await req.json();
    if (!organizationId || !planId) {
      return errorResponse({
        fileName: "create-stripe-checkout/index.ts",
        functionName: "handler",
        status: 400,
        details: "Organization ID and Plan ID are required",
      });
    }

    // Get the origin from the request headers for redirect URLs
    const origin = req.headers.get("origin") || "https://app.hubflo.ai";
    // Get organization details
    const { data: organization, error: orgError } = await supabaseClient
      .from("organizations")
      .select("id, stripe_customer_id, stripe_subscription_id")
      .eq("id", organizationId)
      .single();
    if (orgError || !organization)
      return errorResponse({
        fileName: "create-stripe-checkout/index.ts",
        functionName: "handler",
        status: 400,
        message: "Organization not found",
        details: orgError,
      });

    // Get plan details
    const { data: plan, error: planError } = await supabaseClient
      .from("plans")
      .select("stripe_price_id")
      .eq("id", planId)
      .single();
    if (planError || !plan)
      return errorResponse({
        fileName: "create-stripe-checkout/index.ts",
        functionName: "handler",
        status: 400,
        message: "Plan not found",
        details: planError,
      });

    // Create Stripe customer if not exists
    let stripeCustomerId = organization.stripe_customer_id;
    if (!stripeCustomerId) {
      // Get profile email
      const { data: profileData, error: profileError } = await supabaseClient
        .from("profiles")
        .select("email")
        .eq("organization_id", organizationId);
      if (profileError || !profileData || !profileData[0])
        return errorResponse({
          fileName: "create-stripe-checkout/index.ts",
          functionName: "handler",
          status: 400,
          message: "Profile not found",
          details: profileError,
        });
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
      if (updateOrgError)
        return errorResponse({
          fileName: "create-stripe-checkout/index.ts",
          functionName: "handler",
          status: 500,
          message: "Failed to update organization with Stripe customer ID",
          details: updateOrgError,
        });
    }

    // Get Stripe price
    const prices = await stripe.prices.list({
      lookup_keys: [plan.stripe_price_id],
    });
    if (!prices.data.length)
      return errorResponse({
        fileName: "create-stripe-checkout/index.ts",
        functionName: "handler",
        status: 400,
        message: "Stripe price not found",
      });

    let session;
    if (!organization.stripe_subscription_id) {
      // No subscription: create checkout session
      const discounts = STRIPE_COUPON_ID ? [{ coupon: STRIPE_COUPON_ID }] : [];
      session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        line_items: [
          {
            price: prices.data[0].id,
            quantity: 1,
          },
        ],
        success_url: `${origin}/thank-you`,
        cancel_url: `${origin}/payment`,
        mode: "subscription",
        discounts,
        subscription_data: {
          trial_period_days: 3,
          trial_settings: {
            end_behavior: {
              missing_payment_method: "cancel",
            }
          },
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
      if (!subscriptionItem.data.length)
        return errorResponse({
          fileName: "create-stripe-checkout/index.ts",
          functionName: "handler",
          status: 400,
          message: "Subscription item not found",
        });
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
              return_url: `${origin}/thank-you`,
            },
          },
        },
      });
    }
    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (error) {
    return errorResponse({
      fileName: "create-stripe-checkout/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});