import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import Stripe from "https://esm.sh/stripe@12.0.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";
const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  apiVersion: "2023-10-16",
});
const supabaseClient = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    console.log("Received CORS preflight request");
    return new Response(null, {
      headers: corsHeaders,
    });
  }
  console.log(`Incoming request: ${req.method} ${req.url}`);
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    console.error("No Stripe signature found in headers");
    return new Response(
      JSON.stringify({
        error: "No signature found",
      }),
      {
        status: 400,
        headers: corsHeaders,
      }
    );
  }
  try {
    const body = await req.text();
    console.log("Request body received");
    const event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret
    );
    console.log(`Stripe event constructed: ${event.type}`);
    switch (event.type) {
      case "customer.subscription.created": {
        // Update stripe_subscription_id on DB
        const subscription = event.data.object;
        const organizationId = subscription.metadata.organizationId;
        console.log(
          `Handling subscription.created for org ${organizationId}, subscription ${subscription.id}, plan ${subscription.metadata.planId}`
        );
        const { error: updateError } = await supabaseClient
          .from("organizations")
          .update({
            stripe_subscription_id: subscription.id,
            plan_id: subscription.metadata.planId,
            subscription_status: subscription.status,
          })
          .eq("id", organizationId);
        if (updateError) {
          console.error(
            "Error updating organization on subscription.created:",
            updateError
          );
          throw updateError;
        }
        console.log(
          `Organization ${organizationId} updated with new subscription ${subscription.id}`
        );
        break;
      }
      case "customer.subscription.updated": {
        const subscription = event.data.object;
        const prevSubscription = event.data.previous_attributes;
        const organizationId = subscription.metadata.organizationId;
        const subscriptionStatus = subscription.status;
        console.log(
          `Handling subscription.updated for org ${organizationId}, subscription ${subscription.id}, status ${subscriptionStatus}`
        );
        if (subscriptionStatus === "active") {
          // Safely extract previous items with proper type checking
          const prevItems = prevSubscription?.items;
          const oldAmount = (prevItems && 'data' in prevItems && Array.isArray(prevItems.data) && prevItems.data.length > 0)
            ? prevItems.data[0]?.price?.unit_amount || 0
            : 0;
          const currentItems = subscription.items?.data;
          const newAmount = (currentItems && currentItems.length > 0)
            ? currentItems[0]?.price?.unit_amount || 0
            : 0;
          
           if (newAmount < oldAmount) {
            // Calculate the price difference
            const priceDifference = oldAmount - newAmount;
            // TODO: Implement proper proration logic based on billing cycle
            // This should calculate the actual refund amount based on:
            // - Time remaining in the current billing period
            // - Whether the customer has already been charged for this period
             console.log(
              `Price decreased for org ${organizationId}, difference: ${priceDifference}. TODO: Implement proration logic.`
             );
           }
          const { data: plan, error: planError } = await supabaseClient
            .from("plans")
            .select("id")
            .eq("stripe_price_id", subscription.items.data[0].price.lookup_key)
            .single();
          if (planError) {
            console.error(
              "Error fetching plan for active subscription:",
              planError
            );
            throw planError;
          }
          const planId = plan.id;
          console.log(`Fetched planId ${planId} for org ${organizationId}`);
          const { error: updateError } = await supabaseClient
            .from("organizations")
            .update({
              plan_id: planId,
              subscription_status: subscriptionStatus,
            })
            .eq("id", organizationId);
          if (updateError) {
            console.error(
              "Error updating organization for active subscription:",
              updateError
            );
            throw updateError;
          }
          console.log(
            `Organization ${organizationId} updated to plan ${planId} and status active`
          );
        } else {
          const { error: updateError } = await supabaseClient
            .from("organizations")
            .update({
              subscription_status: subscriptionStatus,
            })
            .eq("id", organizationId);
          if (updateError) {
            console.error(
              "Error updating organization for non-active subscription:",
              updateError
            );
            throw updateError;
          }
          console.log(
            `Organization ${organizationId} updated to status ${subscriptionStatus}`
          );
        }
        break;
      }
      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }
    return new Response(
      JSON.stringify({
        received: true,
      }),
      {
        status: 200,
        headers: corsHeaders,
      }
    );
  } catch (error) {
    console.error(
      "Error in Stripe webhook handler:",
      error && (error.stack || error.message || error)
    );
    return new Response(
      JSON.stringify({
        error: error.message,
      }),
      {
        status: 400,
        headers: corsHeaders,
      }
    );
  }
});
