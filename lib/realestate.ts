import type { Listing, Inquiry } from '@/lib/types';
import { scoreListing, type PreferenceProfile } from '@/lib/recommendations';

/**
 * Genuine real-estate domain logic. Every function here is deterministic and
 * operates on real data only. Nothing in this module is machine learning.
 */

export interface QualityBreakdown {
  title: number;
  description: number;
  images: number;
  price: number;
  area: number;
  rooms: number;
  location: number;
  amenities: number;
  energyRating: number;
  media: number;
}

export interface ListingQuality {
  score: number; // 0-100
  breakdown: QualityBreakdown;
}

/**
 * Calculate a transparent listing-quality score from the fields populated on a
 * real listing. Each component is individually auditable via `breakdown`.
 */
export function calculateListingQuality(listing: Listing): ListingQuality {
  const breakdown: QualityBreakdown = {
    title: listing.title?.trim() ? 5 : 0,
    description: (() => {
      const len = (listing.description ?? '').trim().length;
      if (len >= 400) return 20;
      if (len >= 200) return 14;
      if (len >= 80) return 8;
      return 0;
    })(),
    images: (() => {
      const n = listing.image_urls?.length ?? 0;
      if (n >= 6) return 20;
      if (n >= 3) return 14;
      if (n >= 1) return 8;
      return 0;
    })(),
    price: typeof listing.price === 'number' && listing.price > 0 ? 15 : 0,
    area: typeof listing.area_sqft === 'number' && listing.area_sqft > 0 ? 10 : 0,
    rooms: (() => {
      const hasBed = typeof listing.bedrooms === 'number' && listing.bedrooms > 0;
      const hasBath = typeof listing.bathrooms === 'number' && listing.bathrooms > 0;
      if (hasBed && hasBath) return 10;
      if (hasBed || hasBath) return 5;
      return 0;
    })(),
    location: listing.location?.trim() ? 5 : 0,
    amenities: (listing.amenities?.length ?? 0) >= 3 ? 5 : 0,
    energyRating: listing.energy_rating ? 5 : 0,
    media: listing.virtual_tour_url || listing.video_url ? 5 : 0,
  };

  const score = Math.min(
    100,
    Object.values(breakdown).reduce((sum, v) => sum + v, 0),
  );
  return { score, breakdown };
}

/**
 * Match a single property to a derived preference profile. Convenience wrapper
 * around the transparent recommendation scoring used by the recommendation
 * engine, so property matching and recommendations stay consistent.
 */
export function matchPropertyToPreference(profile: PreferenceProfile, listing: Listing) {
  return scoreListing(profile, listing);
}

export interface PrioritizedInquiry {
  inquiry: Inquiry;
  score: number;
  reasons: string[];
}

/**
 * Rank inquiries by genuine signals: completeness, recency, status and whether
 * they target a specific, well-documented property.
 */
export function prioritizeInquiries(inquiries: Inquiry[]): PrioritizedInquiry[] {
  return inquiries
    .map((inquiry) => {
      const reasons: string[] = [];
      let score = 0;

      // Completeness (40): name, valid email, phone, substantive message.
      let completeness = 0;
      if (inquiry.name?.trim()) completeness += 8;
      if (inquiry.email?.includes('@')) completeness += 8;
      if (inquiry.phone?.trim()) completeness += 8;
      const msgLen = (inquiry.message ?? '').trim().length;
      if (msgLen >= 80) completeness += 16;
      else if (msgLen >= 20) completeness += 8;
      score += completeness;
      if (completeness >= 32) reasons.push('Complete inquiry details');

      // Recency (20)
      const ageHours = ageInHours(inquiry.created_at);
      let recency = 0;
      if (ageHours != null) {
        if (ageHours <= 24) recency = 20;
        else if (ageHours <= 24 * 7) recency = 12;
        else if (ageHours <= 24 * 30) recency = 6;
        if (recency === 20) reasons.push('Received in the last 24 hours');
        else if (recency === 12) reasons.push('Received this week');
      }
      score += recency;

      // Status (20): new inquiries are highest priority.
      const statusPoints: Record<string, number> = { new: 20, contacted: 8, spam: 0, closed: 2 };
      const status = statusPoints[inquiry.status] ?? 8;
      score += status;
      if (inquiry.status === 'new') reasons.push('Unhandled new inquiry');

      // Specific property interest (20)
      const hasProperty = Boolean(inquiry.property_id);
      const propertyDocumented = Boolean(inquiry.property && (inquiry.property.title || inquiry.property.location));
      if (hasProperty && propertyDocumented) {
        score += 20;
        reasons.push('Targets a specific, documented property');
      } else if (hasProperty) {
        score += 10;
      }

      score = Math.max(0, Math.min(100, Math.round(score)));
      return { inquiry, score, reasons };
    })
    .sort((a, b) => b.score - a.score);
}

function ageInHours(iso: string | undefined): number | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  return (Date.now() - then) / 3_600_000;
}

/**
 * Detect likely duplicate listings using two independent heuristics:
 *   1. Exact: normalized title + location + price.
 *   2. Fuzzy: location + bedrooms + bathrooms + price + rounded area.
 * Returns groups of listings that appear to be duplicates (size >= 2).
 */
export function findDuplicateGroups(listings: Listing[]): Listing[][] {
  const exact = new Map<string, Listing[]>();
  const fuzzy = new Map<string, Listing[]>();

  for (const l of listings) {
    const exactKey = [
      (l.title ?? '').trim().toLowerCase().replace(/\s+/g, ' '),
      (l.location ?? '').trim().toLowerCase(),
      Math.round(l.price ?? 0),
    ].join('|');

    const area = typeof l.area_sqft === 'number' ? l.area_sqft : 0;
    const fuzzyKey = [
      (l.location ?? '').trim().toLowerCase(),
      l.bedrooms ?? -1,
      l.bathrooms ?? -1,
      Math.round(l.price ?? 0),
      Math.round(area / 50),
    ].join('|');

    push(exact, exactKey, l);
    push(fuzzy, fuzzyKey, l);
  }

  const groups = new Map<string, Listing[]>();
  for (const map of [exact, fuzzy]) {
    for (const [, group] of map) {
      if (group.length < 2) continue;
      const representativeId = group.map((g) => g.id).sort().join(',');
      if (!groups.has(representativeId)) groups.set(representativeId, group);
    }
  }

  return [...groups.values()];
}

function push(map: Map<string, Listing[]>, key: string, listing: Listing) {
  if (!key) return;
  if (!map.has(key)) map.set(key, []);
  map.get(key)!.push(listing);
}
