import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@12.0.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";
import { errorResponse } from "../_shared/errorResponse.ts";

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const { customerId, returnUrl } = await req.json();
    if (!customerId || !returnUrl) {
      return errorResponse({
        fileName: "create-billing-portal/index.ts",
        functionName: "handler",
        status: 400,
        details: "Missing customerId or returnUrl",
      });
    }
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      return errorResponse({
        fileName: "create-billing-portal/index.ts",
        functionName: "handler",
        status: 500,
        details: "STRIPE_SECRET_KEY environment variable is not set",
      });
    }
    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return errorResponse({
      fileName: "create-billing-portal/index.ts",
      functionName: "handler",
      status: 500,
      details: error,
    });
  }
});
