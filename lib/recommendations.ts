import type {
  Listing,
  AiRecommendation,
  SavedSearch,
  ExplanationFactor,
  Explanation,
  ExplainListingOptions,
} from '@/lib/types';

/**
 * Transparent, rules-based property recommendation engine.
 *
 * This is intentionally NOT machine learning. It derives a preference profile
 * from a user's genuine activity in the database (saved properties, recently
 * viewed listings, submitted inquiries and saved searches) and scores candidate
 * listings with a fixed, auditable weighting scheme. The algorithm is described
 * in full in `docs/recommendations.md`.
 */

export interface PreferenceProfile {
  budgetMin: number | null;
  budgetMax: number | null;
  preferredLocations: string[];
  minBedrooms: number | null;
  minBathrooms: number | null;
  preferredAmenities: string[];
  signalCount: number;
}

export interface RecommendationSignals {
  savedListings?: Listing[];
  viewedListings?: Listing[];
  inquiryListings?: Listing[];
  savedSearches?: SavedSearch[];
}

export const RECOMMENDATION_WEIGHTS = {
  budget: 30,
  location: 25,
  bedrooms: 15,
  bathrooms: 10,
  amenities: 10,
  quality: 10,
} as const;

export const MAX_RECOMMENDATION_SCORE = 100;

function normalizeLocation(location: string | null | undefined): string {
  return (location ?? '').trim().toLowerCase();
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Build a preference profile from a user's real activity signals.
 * Pure function: no database access.
 */
export function derivePreferenceProfile(signals: RecommendationSignals): PreferenceProfile {
  const saved = signals.savedListings ?? [];
  const viewed = signals.viewedListings ?? [];
  const inquired = signals.inquiryListings ?? [];
  const searches = signals.savedSearches ?? [];

  const interacted = [...saved, ...viewed, ...inquired];
  const prices = interacted.map((l) => l.price).filter((p) => typeof p === 'number' && p > 0);

  // Budget bounds from explicit saved searches take precedence.
  const searchMinPrices = searches.map((s) => s.filters.minPrice).filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));
  const searchMaxPrices = searches.map((s) => s.filters.maxPrice).filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));

  const target = prices.length ? median(prices) : (searchMinPrices[0] ?? searchMaxPrices[0] ?? 0);

  let budgetMin: number | null = null;
  let budgetMax: number | null = null;
  if (searchMinPrices.length || searchMaxPrices.length) {
    budgetMin = searchMinPrices.length ? Math.min(...searchMinPrices) : target ? Math.round(target * 0.5) : null;
    budgetMax = searchMaxPrices.length ? Math.max(...searchMaxPrices) : target ? Math.round(target * 2) : null;
  } else if (target > 0) {
    budgetMin = Math.round(target * 0.8);
    budgetMax = Math.round(target * 1.25);
  }

  // Preferred locations from interacted listings + saved searches.
  const preferredLocations = new Set<string>();
  for (const l of interacted) {
    const loc = normalizeLocation(l.location);
    if (loc) preferredLocations.add(loc);
  }
  for (const s of searches) {
    const loc = normalizeLocation(s.filters.location);
    if (loc && loc !== 'all locations') preferredLocations.add(loc);
  }

  // Minimum bedrooms/bathrooms: the highest requirement the user has expressed.
  const bedroomValues = [
    ...interacted.map((l) => l.bedrooms).filter((n): n is number => typeof n === 'number' && !Number.isNaN(n)),
    ...searches.map((s) => s.filters.bedrooms).filter((n): n is number => typeof n === 'number' && !Number.isNaN(n)),
  ];
  const bathroomValues = interacted
    .map((l) => l.bathrooms)
    .filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));

  const minBedrooms = bedroomValues.length ? Math.max(...bedroomValues) : null;
  const minBathrooms = bathroomValues.length ? Math.max(...bathroomValues) : null;

  // Amenities that appear in at least half of the interacted listings.
  const amenityCounts = new Map<string, number>();
  for (const l of interacted) {
    for (const a of l.amenities ?? []) {
      const key = a.trim().toLowerCase();
      if (key) amenityCounts.set(key, (amenityCounts.get(key) ?? 0) + 1);
    }
  }
  const threshold = Math.max(1, Math.ceil(interacted.length / 2));
  const preferredAmenities = [...amenityCounts.entries()]
    .filter(([, count]) => count >= threshold)
    .map(([key]) => key);

  return {
    budgetMin,
    budgetMax,
    preferredLocations: [...preferredLocations],
    minBedrooms,
    minBathrooms,
    preferredAmenities,
    signalCount: interacted.length + searches.length,
  };
}

export interface ScoredListing {
  listing: Listing;
  score: number;
  reasons: string[];
}

/**
 * Break down a listing's score against a preference profile into auditable
 * factors. Each factor carries the points awarded, the maximum weight, a
 * positive `reason` (when the factor is a match), an optional
 * `negativeReason` (a missing-fit explanation) and optional `details` (extra
 * positive sub-reasons).
 *
 * The points produced here are the single source of truth for both
 * `scoreListing` (the match score + headline reasons) and `explainListing`
 * (the structured explanation), guaranteeing the explanation is always
 * consistent with the reported score.
 */
export function scoreFactors(profile: PreferenceProfile, listing: Listing): ExplanationFactor[] {
  return [
    scoreBudgetFactor(profile, listing),
    scoreLocationFactor(profile, listing),
    scoreBedroomsFactor(profile, listing),
    scoreBathroomsFactor(profile, listing),
    scoreAmenitiesFactor(profile, listing),
    scoreQualityFactor(listing),
  ];
}

function factor(
  name: string,
  weight: number,
  points: number,
  contributesToScore: boolean,
  reason?: string,
  negativeReason?: string,
  details?: string[],
): ExplanationFactor {
  return { name, weight, points, contributesToScore, reason, negativeReason, details };
}

function scoreBudgetFactor(profile: PreferenceProfile, listing: Listing): ExplanationFactor {
  const weight = RECOMMENDATION_WEIGHTS.budget;
  const { budgetMin, budgetMax } = profile;
  if (budgetMin != null && budgetMax != null) {
    if (listing.price >= budgetMin && listing.price <= budgetMax) {
      return factor(
        'budget',
        weight,
        weight,
        true,
        `Within your budget of ${formatBudget(budgetMin)} – ${formatBudget(budgetMax)}`,
      );
    }
    if (listing.price > 0 && budgetMin > 0) {
      const ratio = clamp(Math.min(listing.price / budgetMin, budgetMax / listing.price), 0, 1);
      const points = Math.round(weight * ratio);
      let negativeReason: string | undefined;
      if (listing.price > budgetMax) {
        negativeReason = `Price ${formatBudget(listing.price)} is above your budget of ${formatBudget(budgetMax)}`;
      } else if (listing.price < budgetMin) {
        negativeReason = `Price ${formatBudget(listing.price)} is below your minimum of ${formatBudget(budgetMin)}`;
      }
      return factor('budget', weight, points, true, undefined, negativeReason);
    }
    return factor('budget', weight, 0, true);
  }
  return factor('budget', weight, Math.round(weight / 2), true);
}

function scoreLocationFactor(profile: PreferenceProfile, listing: Listing): ExplanationFactor {
  const weight = RECOMMENDATION_WEIGHTS.location;
  const loc = normalizeLocation(listing.location);
  if (profile.preferredLocations.length === 0) {
    return factor('location', weight, Math.round(weight / 2), true);
  }
  const match = profile.preferredLocations.some((p) => loc.includes(p) || p.includes(loc));
  if (match) {
    return factor('location', weight, weight, true, `Located in ${listing.location}`);
  }
  return factor('location', weight, 0, true, undefined, `Location doesn't match your preferred areas`);
}

function scoreBedroomsFactor(profile: PreferenceProfile, listing: Listing): ExplanationFactor {
  const weight = RECOMMENDATION_WEIGHTS.bedrooms;
  if (profile.minBedrooms == null) {
    return factor('bedrooms', weight, Math.round(weight / 2), true);
  }
  if (listing.bedrooms == null) {
    return factor('bedrooms', weight, Math.round(weight / 3), true);
  }
  if (listing.bedrooms >= profile.minBedrooms) {
    return factor('bedrooms', weight, weight, true, `Has ${listing.bedrooms}+ bedrooms`);
  }
  const points = Math.round(weight * (listing.bedrooms / profile.minBedrooms));
  const negativeReason = `Has ${listing.bedrooms} bedroom${listing.bedrooms === 1 ? '' : 's'}, below your minimum of ${profile.minBedrooms}`;
  return factor('bedrooms', weight, points, true, undefined, negativeReason);
}

function scoreBathroomsFactor(profile: PreferenceProfile, listing: Listing): ExplanationFactor {
  const weight = RECOMMENDATION_WEIGHTS.bathrooms;
  if (profile.minBathrooms == null) {
    return factor('bathrooms', weight, Math.round(weight / 2), true);
  }
  if (listing.bathrooms == null) {
    return factor('bathrooms', weight, Math.round(weight / 3), true);
  }
  if (listing.bathrooms >= profile.minBathrooms) {
    return factor('bathrooms', weight, weight, true, `Has ${listing.bathrooms}+ bathrooms`);
  }
  const points = Math.round(weight * (listing.bathrooms / profile.minBathrooms));
  const negativeReason = `Has ${listing.bathrooms} bathroom${listing.bathrooms === 1 ? '' : 's'}, below your minimum of ${profile.minBathrooms}`;
  return factor('bathrooms', weight, points, true, undefined, negativeReason);
}

function scoreAmenitiesFactor(profile: PreferenceProfile, listing: Listing): ExplanationFactor {
  const weight = RECOMMENDATION_WEIGHTS.amenities;
  if (profile.preferredAmenities.length === 0) {
    return factor('amenities', weight, Math.round(weight / 2), true);
  }
  const listingAmenities = (listing.amenities ?? []).map((a) => a.trim().toLowerCase());
  const matched = profile.preferredAmenities.filter((a) => listingAmenities.includes(a));
  if (matched.length > 0) {
    const points = Math.round(weight * (matched.length / profile.preferredAmenities.length));
    return factor('amenities', weight, points, true, `Includes preferred amenities: ${matched.join(', ')}`);
  }
  const negativeReason = `Missing your preferred amenities (${profile.preferredAmenities.join(', ')})`;
  return factor('amenities', weight, 0, true, undefined, negativeReason);
}

function scoreQualityFactor(listing: Listing): ExplanationFactor {
  const weight = RECOMMENDATION_WEIGHTS.quality;
  let points = 0;
  const details: string[] = [];
  if (listing.featured) {
    points += 4;
    details.push('Featured listing');
  }
  const imageCount = listing.image_urls?.length ?? 0;
  if (imageCount > 0) {
    points += 3;
    details.push(imageCount > 1 ? 'Multiple photos' : 'Has photos');
  }
  if ((listing.description?.length ?? 0) > 120) {
    points += 3;
    details.push('Detailed description');
  }
  const reason = listing.featured ? 'Featured listing' : undefined;
  return factor('quality', weight, points, true, reason, undefined, details);
}

/**
 * Score a single listing against a preference profile.
 * Pure function: deterministic and fully testable.
 */
export function scoreListing(profile: PreferenceProfile, listing: Listing): ScoredListing {
  const factors = scoreFactors(profile, listing);
  let score = 0;
  const reasons: string[] = [];
  for (const f of factors) {
    score += f.points;
    if (f.reason) reasons.push(f.reason);
  }
  score = clamp(Math.round(score), 0, MAX_RECOMMENDATION_SCORE);
  return { listing, score, reasons };
}

/**
 * Compute a deterministic similarity score (0-10) describing how much a listing
 * resembles the user's previously interacted listings, based purely on real
 * overlap of location, price band and bedroom count. Used for explanation
 * factors only — it does NOT alter the audited match score.
 */
function similarityPoints(listing: Listing, references: Listing[]): { points: number; matchCount: number; total: number } {
  const total = references.length;
  if (total === 0) return { points: 0, matchCount: 0, total: 0 };
  const candidateLoc = normalizeLocation(listing.location);
  let matchCount = 0;
  for (const ref of references) {
    const refLoc = normalizeLocation(ref.location);
    const locMatch = candidateLoc.includes(refLoc) || refLoc.includes(candidateLoc);
    const priceMatch =
      listing.price > 0 && ref.price > 0 && Math.min(listing.price, ref.price) / Math.max(listing.price, ref.price) >= 0.8;
    const bedMatch =
      listing.bedrooms != null && ref.bedrooms != null && Math.abs(listing.bedrooms - ref.bedrooms) <= 1;
    if (locMatch || priceMatch || bedMatch) matchCount++;
  }
  const points = Math.round((matchCount / total) * RECOMMENDATION_WEIGHTS.quality);
  return { points, matchCount, total };
}

function buildSimilarityFactor(
  name: string,
  listing: Listing,
  references: Listing[],
  singular: string,
  plural: string,
): ExplanationFactor | null {
  const { points, matchCount, total } = similarityPoints(listing, references);
  if (total === 0) return null;
  let reason: string | undefined;
  let negativeReason: string | undefined;
  if (matchCount > 0) {
    reason = `Similar to ${matchCount} of your ${total} ${total === 1 ? singular : plural}`;
  } else {
    negativeReason = `Doesn't resemble your ${total} ${total === 1 ? singular : plural}`;
  }
  return factor(name, RECOMMENDATION_WEIGHTS.quality, points, false, reason, negativeReason);
}

/**
 * Build a deterministic, auditable explanation for a recommendation.
 *
 * Core fit factors (budget, location, bedrooms, bathrooms, amenities, quality)
 * contribute to `matchScore`, which is always identical to the score produced
 * by `scoreListing`. Optional similarity factors (saved-property similarity,
 * recently-viewed similarity) are derived from real user activity and are
 * explanation-only — they are flagged `contributesToScore: false` so they never
 * alter the audited score.
 *
 * Factors such as "investment objective" and "rental yield / ROI" are only
 * included when the underlying listing data is present. Listings in this system
 * do not carry stored investment metrics, so those factors are intentionally
 * omitted here rather than fabricated.
 */
export function explainListing(
  profile: PreferenceProfile,
  listing: Listing,
  options?: ExplainListingOptions,
): Explanation {
  const factors = scoreFactors(profile, listing);

  const similarity: ExplanationFactor[] = [];
  const saved = buildSimilarityFactor('saved_property_similarity', listing, options?.savedListings ?? [], 'saved property', 'saved properties');
  if (saved) similarity.push(saved);
  const viewed = buildSimilarityFactor('recently_viewed_similarity', listing, options?.viewedListings ?? [], 'recently viewed property', 'recently viewed properties');
  if (viewed) similarity.push(viewed);

  const allFactors = [...factors, ...similarity];

  const matchScore = clamp(
    Math.round(allFactors.filter((f) => f.contributesToScore).reduce((sum, f) => sum + f.points, 0)),
    0,
    MAX_RECOMMENDATION_SCORE,
  );

  const positiveReasons: string[] = [];
  const negativeReasons: string[] = [];
  for (const f of allFactors) {
    if (f.reason) positiveReasons.push(f.reason);
    for (const detail of f.details ?? []) positiveReasons.push(detail);
    if (f.negativeReason) negativeReasons.push(f.negativeReason);
  }

  return { matchScore, factors: allFactors, positiveReasons, negativeReasons };
}

/**
 * Rank candidate listings against a preference profile.
 * Already-interacted listings are excluded so recommendations stay fresh.
 */
export function rankListings(
  profile: PreferenceProfile,
  listings: Listing[],
  excludeIds: string[] = [],
): AiRecommendation[] {
  const exclude = new Set(excludeIds);
  return listings
    .filter((l) => !exclude.has(l.id))
    .map((listing) => {
      const { score, reasons } = scoreListing(profile, listing);
      return { listing_id: listing.id, match_score: score, reasons, listing };
    })
    .sort((a, b) => {
      if (b.match_score !== a.match_score) return b.match_score - a.match_score;
      return new Date(b.listing.created_at ?? 0).getTime() - new Date(a.listing.created_at ?? 0).getTime();
    });
}

function formatBudget(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}
