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
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }
  try {
    const { organizationId, planId, customerId } = await req.json();
    if (!organizationId || !planId || !customerId) {
      return new Response(
        JSON.stringify({
          error: "Organization ID, Plan ID, and Customer ID are required",
        }),
        {
          status: 400,
          headers: corsHeaders,
        }
      );
    }
    // Get plan details
    const { data: plan, error: planError } = await supabaseClient
      .from("plans")
      .select("*")
      .eq("id", planId)
      .single();
    if (planError) throw planError;
    const prices = await stripe.prices.list({
      lookup_keys: [plan.stripe_price_id],
      expand: ["data.product"],
    });
    // Get stripe_subscription_id from organizations table in database
    const { data: organization, error: subscriptionError } =
      await supabaseClient
        .from("organizations")
        .select("stripe_subscription_id")
        .eq("id", organizationId)
        .single();
    if (subscriptionError) throw subscriptionError;
    let invoice;
    if (!organization?.stripe_subscription_id) {
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [
          {
            price: prices.data[0].id,
          },
        ],
        payment_behavior: "default_incomplete",
        metadata: {
          planId,
          organizationId,
        },
      });
      invoice = await stripe.invoices.retrieve(subscription.latest_invoice);
    } else {
      // Update the subscription
      const subscription = await stripe.subscriptions.retrieve(
        organization.stripe_subscription_id
      );
      const updatedSubscription = await stripe.subscriptions.update(organization.stripe_subscription_id, {
        cancel_at_period_end: false,
        payment_behavior: "default_incomplete",
        proration_behavior: "always_invoice",
        items: [
          {
            id: subscription.items.data[0].id,
            price: prices.data[0].id,
          },
        ],
        metadata: {
          planId,
          organizationId
        }
      });
      invoice = await stripe.invoices.retrieve(updatedSubscription.latest_invoice);
    }
    return new Response(
      JSON.stringify({
        url: invoice.hosted_invoice_url,
      }),
      {
        status: 200,
        headers: corsHeaders,
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({
        error: error.message,
      }),
      {
        status: 500,
        headers: corsHeaders,
      }
    );
  }
});
