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

const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') || '';

serve(async (req) => {
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return new Response(
      JSON.stringify({ error: 'No signature found' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await req.text();
    const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const organizationId = subscription.metadata.organizationId;
        const planId = subscription.metadata.planId;

        if (!organizationId || !planId) {
          throw new Error('Missing organization or plan ID in subscription metadata');
        }

        const subscriptionStatus = subscription.status;
        const currentPeriodEnd = new Date(subscription.current_period_end * 1000).toISOString();

        // Update organization subscription status
        const { error: updateError } = await supabaseClient
          .from('organizations')
          .update({
            stripe_subscription_id: subscription.id,
            subscription_status: subscriptionStatus,
            current_period_end: currentPeriodEnd,
            plan_id: subscriptionStatus === 'active' ? planId : null,
          })
          .eq('id', organizationId);

        if (updateError) throw updateError;
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
        const organizationId = subscription.metadata.organizationId;

        if (!organizationId) {
          throw new Error('Missing organization ID in subscription metadata');
        }

        // Reset monthly usage counters on successful payment
        const { error: updateError } = await supabaseClient
          .from('organizations')
          .update({
            conversations_this_month: 0,
            conversations_reset_date: new Date().toISOString(),
          })
          .eq('id', organizationId);

        if (updateError) throw updateError;
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subscription = await stripe.subscriptions.retrieve(invoice.subscription as string);
        const organizationId = subscription.metadata.organizationId;

        if (!organizationId) {
          throw new Error('Missing organization ID in subscription metadata');
        }

        // Update organization subscription status to past_due
        const { error: updateError } = await supabaseClient
          .from('organizations')
          .update({
            subscription_status: 'past_due',
          })
          .eq('id', organizationId);

        if (updateError) throw updateError;
        break;
      }
    }

    return new Response(
      JSON.stringify({ received: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
}); 