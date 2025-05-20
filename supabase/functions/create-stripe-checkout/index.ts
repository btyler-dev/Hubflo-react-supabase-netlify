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

    // Get subscription_id from organizations table in database
    const { data: organization, error: organizationError } = await supabaseClient
      .from("organizations")
      .select("subscription_id")
      .eq("id", organizationId)
      .single();

    if (organizationError) throw organizationError;

    // Create Stripe checkout session
    const prices = await stripe.prices.list({
      lookup_keys: [plan.stripe_price_id],
      expand: ["data.product"],
    });

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      billing_address_collection: "auto",
      payment_method_types: ["card"],
      line_items: [
        {
          price: prices.data[0].id,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `http://localhost:8080/pricing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `http://localhost:8080/pricing?canceled=true`,
      metadata: {
        organizationId,
        planId,
      },
      subscription_data: {
        subscription: organization.subscription_id,
        metadata: {
          organizationId,
          planId,
        },
      },
    });

    return new Response(
      JSON.stringify({
        url: session.url,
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
