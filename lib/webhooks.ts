import type { Stripe } from 'stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import { logger } from '@/lib/logger';

export type WebhookClaim = 'claimed' | 'already_processed' | 'in_progress' | 'unavailable';

export async function storeWebhookEvent(event: Stripe.Event): Promise<WebhookClaim> {
  const supabase = createAdminClient();
  if (!supabase) {
    logger.error('Webhook storage is unavailable because SUPABASE_SERVICE_ROLE_KEY is not configured');
    return 'unavailable';
  }

  const now = new Date();
  const { error } = await supabase.from('webhook_events').insert({
    stripe_event_id: event.id,
    event_type: event.type,
    payload: event.data.object as unknown as Record<string, unknown>,
    processing_started_at: now.toISOString(),
  });

  if (!error) return 'claimed';

  if (error.code !== '23505') {
    logger.error('Failed to store webhook event', { eventId: event.id, error: error.message });
    return 'unavailable';
  }

  const { data: existing } = await supabase
    .from('webhook_events')
    .select('processed, processing_started_at')
    .eq('stripe_event_id', event.id)
    .maybeSingle();
  if (!existing) return 'unavailable';
  if (existing.processed) return 'already_processed';

  const startedAt = existing.processing_started_at ? new Date(existing.processing_started_at).getTime() : 0;
  const staleBefore = Date.now() - 5 * 60 * 1000;
  if (startedAt > staleBefore) return 'in_progress';

  const { data: reclaimed } = await supabase
    .from('webhook_events')
    .update({ processing_started_at: now.toISOString(), error: null })
    .eq('stripe_event_id', event.id)
    .eq('processed', false)
    .or(`processing_started_at.is.null,processing_started_at.lt.${new Date(staleBefore).toISOString()}`)
    .select('stripe_event_id')
    .maybeSingle();

  return reclaimed ? 'claimed' : 'in_progress';
}

export async function markWebhookProcessed(stripeEventId: string, error?: string): Promise<void> {
  const supabase = createAdminClient();
  if (!supabase) return;

  await supabase
    .from('webhook_events')
    .update({
      processed: !error,
      processed_at: error ? null : new Date().toISOString(),
      error: error ?? null,
    })
    .eq('stripe_event_id', stripeEventId);
}

export async function getWebhookEvent(stripeEventId: string) {
  const supabase = createAdminClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('webhook_events')
    .select('*')
    .eq('stripe_event_id', stripeEventId)
    .single();

  if (error) return null;
  return data;
}

export async function getUnprocessedWebhooks(limit = 100) {
  const supabase = createAdminClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('webhook_events')
    .select('*')
    .eq('processed', false)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) return [];
  return data;
}
