import Stripe from 'stripe';
import { logger } from '@/lib/logger';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export class BillingConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BillingConfigurationError';
  }
}

export function getBillingConfiguration() {
  const missing: string[] = [];
  if (!process.env.STRIPE_SECRET_KEY) missing.push('STRIPE_SECRET_KEY');
  if (!process.env.STRIPE_WEBHOOK_SECRET) missing.push('STRIPE_WEBHOOK_SECRET');
  if (!process.env.NEXT_PUBLIC_SITE_URL) missing.push('NEXT_PUBLIC_SITE_URL');
  if (!process.env.STRIPE_PRICE_STARTER) missing.push('STRIPE_PRICE_STARTER');
  if (!process.env.STRIPE_PRICE_PROFESSIONAL) missing.push('STRIPE_PRICE_PROFESSIONAL');
  if (!process.env.STRIPE_PRICE_ENTERPRISE) missing.push('STRIPE_PRICE_ENTERPRISE');
  return { configured: missing.length === 0, missing };
}

function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new BillingConfigurationError('Stripe billing is not configured');
  }
  return new Stripe(secretKey, { apiVersion: '2024-04-10' });
}

export const PRICING_TIERS = {
  starter: {
    name: 'Starter',
    price: 29,
    priceId: process.env.STRIPE_PRICE_STARTER || '',
    features: ['Up to 50 listings', 'Basic support', 'Property photos', 'Inquiry forms'],
    maxListings: 50,
  },
  professional: {
    name: 'Professional',
    price: 89,
    priceId: process.env.STRIPE_PRICE_PROFESSIONAL || '',
    features: ['Up to 500 listings', 'Priority support', 'Virtual tours', 'Custom branding'],
    maxListings: 500,
  },
  enterprise: {
    name: 'Enterprise',
    price: 149,
    priceId: process.env.STRIPE_PRICE_ENTERPRISE || '',
    features: ['Unlimited listings', 'Dedicated support', 'API access', 'White-label domain'],
    maxListings: -1,
  },
} as const;

export async function createCheckoutSession(
  agencyId: string,
  tier: keyof typeof PRICING_TIERS,
  idempotencyKey?: string,
) {
  const supabase = await createClient();
  const stripe = getStripeClient();
  const priceId = PRICING_TIERS[tier].priceId;
  if (!priceId) {
    throw new BillingConfigurationError(`Stripe price is not configured for ${tier}`);
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) throw new BillingConfigurationError('NEXT_PUBLIC_SITE_URL is not configured');

  const { data: agency, error: agencyError } = await supabase
    .from('agencies')
    .select('email, stripe_customer_id')
    .eq('id', agencyId)
    .single();
  if (agencyError || !agency) throw new Error('Agency not found');

  let customerId = agency?.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: agency?.email,
      metadata: { agency_id: agencyId },
    });
    customerId = customer.id;

    const { error: updateError } = await supabase
      .from('agencies')
      .update({ stripe_customer_id: customerId })
      .eq('id', agencyId);
    if (updateError) throw new Error('Failed to save Stripe customer');
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/admin/billing?success=1`,
    cancel_url: `${siteUrl}/admin/billing?canceled=1`,
    metadata: { agency_id: agencyId, tier },
  }, idempotencyKey ? { idempotencyKey } : undefined);

  return session.url;
}

export async function handleStripeWebhook(event: Stripe.Event) {
  const supabase = createAdminClient();
  if (!supabase) {
    throw new BillingConfigurationError('Stripe webhook processing requires SUPABASE_SERVICE_ROLE_KEY');
  }

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      const priceId = subscription.items.data[0]?.price.id;

      const tier = Object.entries(PRICING_TIERS).find(
        ([, t]) => t.priceId === priceId
      )?.[0] as keyof typeof PRICING_TIERS | undefined;

      const status = subscription.status === 'active' ? 'active' :
        subscription.status === 'trialing' ? 'trialing' :
        subscription.status === 'past_due' ? 'past_due' : 'canceled';

      const { data: agency, error: agencyError } = await supabase
        .from('agencies')
        .select('id')
        .eq('stripe_customer_id', customerId)
        .single();
      if (agencyError || !agency) {
        logger.warn('Ignoring subscription for unknown Stripe customer', { customerId, eventId: event.id });
        break;
      }

      const periodStart = new Date(subscription.current_period_start * 1000).toISOString();
      const periodEnd = new Date(subscription.current_period_end * 1000).toISOString();
      const { error: subscriptionError } = await supabase
        .from('subscriptions')
        .upsert({
          agency_id: agency.id,
          stripe_subscription_id: subscription.id,
          stripe_customer_id: customerId,
          tier: tier ?? 'starter',
          status,
          current_period_start: periodStart,
          current_period_end: periodEnd,
          cancel_at_period_end: subscription.cancel_at_period_end,
          payment_method: null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'stripe_subscription_id' });
      if (subscriptionError) throw subscriptionError;

      const { error: agencyUpdateError } = await supabase
        .from('agencies')
        .update({
          subscription_tier: tier ?? 'starter',
          subscription_status: status,
          trial_ends_at: (subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null),
        })
        .eq('stripe_customer_id', customerId);
      if (agencyUpdateError) throw agencyUpdateError;
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;

      const { error: subscriptionError } = await supabase
        .from('subscriptions')
        .update({ status: 'canceled', updated_at: new Date().toISOString() })
        .eq('stripe_subscription_id', subscription.id);
      if (subscriptionError) throw subscriptionError;

      const { error: agencyUpdateError } = await supabase
        .from('agencies')
        .update({
          subscription_tier: 'starter',
          subscription_status: 'canceled',
        })
        .eq('stripe_customer_id', customerId);
      if (agencyUpdateError) throw agencyUpdateError;
      break;
    }

    case 'invoice.created':
    case 'invoice.finalized':
    case 'invoice.paid':
    case 'invoice.payment_failed':
    case 'invoice.voided':
    case 'invoice.marked_uncollectible': {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === 'string' ? invoice.customer : null;
      if (!customerId) break;

      const { data: agency, error: agencyError } = await supabase
        .from('agencies')
        .select('id')
        .eq('stripe_customer_id', customerId)
        .single();
      if (agencyError || !agency) {
        logger.warn('Ignoring invoice for unknown Stripe customer', { customerId, eventId: event.id });
        break;
      }

      const stripeSubscriptionId = typeof invoice.subscription === 'string'
        ? invoice.subscription
        : invoice.subscription?.id ?? null;
      let subscriptionId: string | null = null;
      if (stripeSubscriptionId) {
        const { data: subscription } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('stripe_subscription_id', stripeSubscriptionId)
          .maybeSingle();
        subscriptionId = subscription?.id ?? null;
      }

      const status = invoice.status === 'paid' ? 'paid'
        : invoice.status === 'void' ? 'void'
          : invoice.status === 'uncollectible' ? 'uncollectible' : 'open';
      const { error: invoiceError } = await supabase
        .from('invoices')
        .upsert({
          agency_id: agency.id,
          subscription_id: subscriptionId,
          stripe_invoice_id: invoice.id,
          amount: invoice.amount_paid || invoice.amount_due || 0,
          currency: invoice.currency,
          status,
          invoice_number: invoice.number ?? invoice.id,
          due_date: invoice.due_date ? new Date(invoice.due_date * 1000).toISOString() : null,
          paid_at: invoice.status_transitions?.paid_at
            ? new Date(invoice.status_transitions.paid_at * 1000).toISOString()
            : null,
          download_url: invoice.invoice_pdf ?? invoice.hosted_invoice_url ?? null,
          line_items: invoice.lines.data.map((line) => ({
            description: line.description ?? 'Subscription',
            amount: line.amount,
            quantity: line.quantity ?? 1,
          })),
          updated_at: new Date().toISOString(),
        }, { onConflict: 'stripe_invoice_id' });
      if (invoiceError) throw invoiceError;
      break;
    }

    default:
      logger.info('Unhandled Stripe webhook', { type: event.type });
  }
}
