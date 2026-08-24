import type { Listing, AiRecommendation, SavedSearch } from '@/lib/types';
import { derivePreferenceProfile, rankListings, explainListing, type PreferenceProfile } from '@/lib/recommendations';
import { logger } from '@/lib/logger';

export interface RecommendationResult {
  recommendations: AiRecommendation[];
  profile: PreferenceProfile;
  usedSignals: boolean;
}

/**
 * Gather a user's real activity signals from the database and produce a ranked
 * list of property recommendations.
 *
 * Signals used (all tenant-scoped to the user/agency):
 *  - saved_properties (joined to listings)
 *  - recently_viewed (joined to listings)
 *  - inquiries created by the user (joined to listings)
 *  - saved_searches (filter preferences)
 */
export async function getRecommendationsForUser(
  userId: string,
  agencyId: string,
  limit = 12,
): Promise<RecommendationResult> {
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();

  const [saved, viewed, inquiries, searches] = await Promise.all([
    supabase
      .from('saved_properties')
      .select('listing:listings(*)')
      .eq('user_id', userId)
      .limit(50),
    supabase
      .from('recently_viewed')
      .select('listing:listings(*)')
      .eq('user_id', userId)
      .limit(50),
    supabase
      .from('inquiries')
      .select('listing:listings(*)')
      .eq('created_by', userId)
      .limit(50),
    supabase.from('saved_searches').select('*').eq('user_id', userId).limit(50),
  ]);

  const savedListings = extractListings(saved.data);
  const viewedListings = extractListings(viewed.data);
  const inquiryListings = extractListings(inquiries.data);
  const savedSearches = (searches.data ?? []) as unknown as SavedSearch[];

  const profile = derivePreferenceProfile({
    savedListings,
    viewedListings,
    inquiryListings,
    savedSearches,
  });

  const { data: candidates, error } = await supabase
    .from('listings')
    .select('*')
    .eq('status', 'active')
    .eq('draft', false)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    logger.error('Failed to load candidate listings for recommendations', { message: error.message });
    return { recommendations: [], profile, usedSignals: profile.signalCount > 0 };
  }

  const excludeIds = new Set<string>([
    ...savedListings.map((l) => l.id),
    ...viewedListings.map((l) => l.id),
    ...inquiryListings.map((l) => l.id),
  ]);

  const recommendations = rankListings(profile, (candidates ?? []) as Listing[], [...excludeIds]).slice(0, limit);

  // Attach a deterministic explanation to each recommendation using the user's
  // real activity signals (saved properties, recently viewed, inquiries).
  for (const rec of recommendations) {
    rec.explanation = explainListing(profile, rec.listing, {
      savedListings,
      viewedListings,
      inquiryListings,
    });
  }

  return { recommendations, profile, usedSignals: profile.signalCount > 0 };
}

function extractListings(rows: unknown): Listing[] {
  if (!Array.isArray(rows)) return [];
  const listings: Listing[] = [];
  for (const row of rows) {
    const listing = (row as { listing?: Listing | Listing[] })?.listing;
    if (Array.isArray(listing)) {
      if (listing[0]) listings.push(listing[0]);
    } else if (listing) {
      listings.push(listing);
    }
  }
  return listings;
}
