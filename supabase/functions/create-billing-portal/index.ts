import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@12.0.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const { customerId, returnUrl } = await req.json();
    if (!customerId || !returnUrl) {
      return new Response(
        JSON.stringify({ error: "Missing customerId or returnUrl" }),
        { status: 400, headers: corsHeaders }
      );
    }
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY environment variable is not set");
    }
    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
    });
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return new Response(
      JSON.stringify({ url: session.url }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
} catch (error) {
    console.error("Error creating billing portal session:", error);
     return new Response(
      JSON.stringify({ error: "Failed to create billing portal session" }),
       { status: 500, headers: corsHeaders }
     );
   }
}); 