import type { Listing } from '@/lib/types';
import { computeTrendSummary, type TrendSummary } from '@/lib/analytics';
import { logger } from '@/lib/logger';

/**
 * Load active, non-draft listings for an agency (or all agencies when
 * `agencyId` is omitted) and compute real price-trend analytics.
 */
export async function getTrendSummary(agencyId?: string): Promise<TrendSummary> {
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();

  let query = supabase
    .from('listings')
    .select('*')
    .eq('status', 'active')
    .eq('draft', false)
    .order('created_at', { ascending: false });

  if (agencyId) {
    query = query.eq('agency_id', agencyId);
  }

  const { data, error } = await query;
  if (error) {
    logger.error('Failed to load listings for trend analytics', { message: error.message });
    return computeTrendSummary([]);
  }

  return computeTrendSummary((data ?? []) as Listing[]);
}
