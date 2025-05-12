import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  try {
    const { organizationId } = await req.json();

    if (!organizationId) {
      return new Response(
        JSON.stringify({ error: 'Organization ID is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Get organization details
    const { data: organization, error: orgError } = await supabaseClient
      .from('organizations')
      .select('*')
      .eq('id', organizationId)
      .single();

    if (orgError) throw orgError;

    // If organization already has a Stripe customer ID, return it
    if (organization.stripe_customer_id) {
      return new Response(
        JSON.stringify({ customerId: organization.stripe_customer_id }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Create a new Stripe customer
    const customer = await stripe.customers.create({
      metadata: {
        organizationId: organization.id,
        organizationName: organization.name,
      },
    });

    // Update organization with Stripe customer ID
    const { error: updateError } = await supabaseClient
      .from('organizations')
      .update({ stripe_customer_id: customer.id })
      .eq('id', organizationId);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({ customerId: customer.id }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}); 