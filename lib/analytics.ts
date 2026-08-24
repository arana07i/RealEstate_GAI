import type { Listing } from '@/lib/types';

/**
 * Real-estate price-trend analytics.
 *
 * All metrics are computed directly from actual listing records (price, area,
 * location and creation date). No external or synthetic market data is used.
 * When the available dataset is too small to be statistically meaningful, the
 * summary explicitly reports its limitations instead of inventing trends.
 */

export interface MonthlyTrend {
  period: string; // YYYY-MM
  count: number;
  avgPrice: number;
  medianPrice: number;
  pricePerSqft: number;
}

export interface LocationTrend {
  location: string;
  count: number;
  avgPrice: number;
  medianPrice: number;
  pricePerSqft: number;
}

export interface TrendSummary {
  totalListings: number;
  averagePrice: number;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  pricePerSqftAverage: number;
  monthly: MonthlyTrend[];
  byLocation: LocationTrend[];
  generatedAt: string;
  hasEnoughData: boolean;
  limitations: string[];
}

export const MINIMUM_LISTINGS_FOR_TRENDS = 5;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function pricePerSqft(listing: Listing): number | null {
  const area = listing.area_sqft ?? null;
  if (!area || area <= 0 || !listing.price) return null;
  return listing.price / area;
}

interface Aggregator {
  prices: number[];
  ppsf: number[];
}

function aggregate(listings: Listing[]): Aggregator {
  const prices: number[] = [];
  const ppsf: number[] = [];
  for (const l of listings) {
    if (typeof l.price === 'number' && l.price > 0) prices.push(l.price);
    const p = pricePerSqft(l);
    if (p != null) ppsf.push(p);
  }
  return { prices, ppsf };
}

function summarizeGroup(listings: Listing[]) {
  const { prices, ppsf } = aggregate(listings);
  return {
    count: listings.length,
    avgPrice: round(average(prices)),
    medianPrice: round(median(prices)),
    pricePerSqft: round(average(ppsf)),
  };
}

/**
 * Compute a full trend summary from a set of listings. Pure function.
 */
export function computeTrendSummary(listings: Listing[], generatedAt = new Date().toISOString()): TrendSummary {
  const { prices, ppsf } = aggregate(listings);
  const limitations: string[] = [];

  const monthlyMap = new Map<string, Listing[]>();
  const locationMap = new Map<string, Listing[]>();
  for (const l of listings) {
    const period = (l.created_at ?? '').slice(0, 7);
    if (period) {
      if (!monthlyMap.has(period)) monthlyMap.set(period, []);
      monthlyMap.get(period)!.push(l);
    }
    const loc = (l.location ?? 'Unknown').trim();
    if (!locationMap.has(loc)) locationMap.set(loc, []);
    locationMap.get(loc)!.push(l);
  }

  const monthly: MonthlyTrend[] = [...monthlyMap.entries()]
    .map(([period, group]) => {
      const summary = summarizeGroup(group);
      return { period, ...summary };
    })
    .sort((a, b) => a.period.localeCompare(b.period));

  const byLocation: LocationTrend[] = [...locationMap.entries()]
    .map(([location, group]) => {
      const summary = summarizeGroup(group);
      return { location, ...summary };
    })
    .sort((a, b) => b.count - a.count);

  const hasEnoughData = listings.length >= MINIMUM_LISTINGS_FOR_TRENDS;

  if (!hasEnoughData) {
    limitations.push(
      `Only ${listings.length} listing(s) available; at least ${MINIMUM_LISTINGS_FOR_TRENDS} are recommended before monthly and location trends become meaningful.`,
    );
  }
  const listingsWithArea = listings.filter((l) => pricePerSqft(l) != null).length;
  if (listings.length > 0 && listingsWithArea === 0) {
    limitations.push('No listings provide a usable area (area_sqft), so price-per-square-foot metrics are unavailable.');
  }

  return {
    totalListings: listings.length,
    averagePrice: round(average(prices)),
    medianPrice: round(median(prices)),
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    pricePerSqftAverage: round(average(ppsf)),
    monthly,
    byLocation,
    generatedAt,
    hasEnoughData,
    limitations,
  };
}
