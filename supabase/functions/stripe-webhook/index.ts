import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
// Inline CORS headers to avoid import issues
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Content-Type": "application/json",
};
const supabaseClient = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    console.log("Received CORS preflight request");
    return new Response(null, {
      headers: corsHeaders,
    });
  }
  console.log(`Incoming request: ${req.method} ${req.url}`);
  try {
    // Use req.text() directly like the working version
    const event = JSON.parse(await req.text());
    console.log(`Stripe event constructed: ${event.type}`);
    switch (event.type) {
      case "customer.subscription.created": {
        const subscription = event.data.object;
        const organizationId = subscription.metadata.organizationId;
        console.log(
          `Handling subscription.created for org ${organizationId}, subscription ${subscription.id}, plan ${subscription.metadata.planId}`
        );
        if (!organizationId) {
          console.error("No organizationId in subscription metadata");
          throw new Error("Missing organizationId in subscription metadata");
        }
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
        if (!organizationId) {
          console.error("No organizationId in subscription metadata");
          throw new Error("Missing organizationId in subscription metadata");
        }
        if (subscriptionStatus === "active") {
          // Safely extract previous items with proper type checking
          const prevItems = prevSubscription?.items;
          const oldAmount =
            prevItems &&
            "data" in prevItems &&
            Array.isArray(prevItems.data) &&
            prevItems.data.length > 0
              ? prevItems.data[0]?.price?.unit_amount || 0
              : 0;
          const currentItems = subscription.items?.data;
          const newAmount =
            currentItems && currentItems.length > 0
              ? currentItems[0]?.price?.unit_amount || 0
              : 0;
          if (newAmount < oldAmount) {
            const priceDifference = oldAmount - newAmount;
            console.log(
              `Price decreased for org ${organizationId}, difference: ${priceDifference}. TODO: Implement proration logic.`
            );
          }
          const priceId = subscription.items.data[0].price.lookup_key;
          console.log(`Looking up plan for stripe_price_id: ${priceId}`);
          const { data: plan, error: planError } = await supabaseClient
            .from("plans")
            .select("id")
            .eq("stripe_price_id", priceId)
            .single();
          if (planError) {
            console.error(
              "Error fetching plan for active subscription:",
              planError,
              "stripe_price_id:",
              priceId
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
        error: error.message || "Unknown error occurred",
      }),
      {
        status: 400,
        headers: corsHeaders,
      }
    );
  }
});
