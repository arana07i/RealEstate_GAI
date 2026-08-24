import { describe, expect, test } from 'vitest';
import { computeTrendSummary, MINIMUM_LISTINGS_FOR_TRENDS } from './analytics';
import type { Listing } from './types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? Math.random().toString(36).slice(2),
    agency_id: 'agency-1',
    title: 'Property',
    description: 'desc',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: ['https://example.com/a.jpg'],
    status: 'active',
    bedrooms: 2,
    bathrooms: 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-15T00:00:00Z',
    updated_at: overrides.created_at ?? '2024-01-15T00:00:00Z',
    created_by: 'u',
    updated_by: 'u',
  };
}

describe('computeTrendSummary', () => {
  test('computes average, median and price per sqft', () => {
    const listings = [
      makeListing({ price: 300000, area_sqft: 1000 }), // 300 /sqft
      makeListing({ price: 500000, area_sqft: 1000 }), // 500
      makeListing({ price: 700000, area_sqft: 1000 }), // 700
    ];
    const summary = computeTrendSummary(listings);
    expect(summary.totalListings).toBe(3);
    expect(summary.averagePrice).toBe(500000);
    expect(summary.medianPrice).toBe(500000);
    expect(summary.pricePerSqftAverage).toBe(500);
    expect(summary.minPrice).toBe(300000);
    expect(summary.maxPrice).toBe(700000);
  });

  test('median is correct for an even number of listings', () => {
    const listings = [
      makeListing({ price: 100000 }),
      makeListing({ price: 300000 }),
      makeListing({ price: 300000 }),
      makeListing({ price: 900000 }),
    ];
    const summary = computeTrendSummary(listings);
    // sorted: 100,300,300,900 -> median (300+300)/2 = 300
    expect(summary.medianPrice).toBe(300000);
  });

  test('groups by month and location', () => {
    const listings = [
      makeListing({ price: 100000, location: 'NYC', created_at: '2024-01-10T00:00:00Z' }),
      makeListing({ price: 200000, location: 'NYC', created_at: '2024-01-20T00:00:00Z' }),
      makeListing({ price: 400000, location: 'LA', created_at: '2024-02-05T00:00:00Z' }),
    ];
    const summary = computeTrendSummary(listings);
    expect(summary.monthly).toHaveLength(2);
    expect(summary.monthly[0].period).toBe('2024-01');
    expect(summary.monthly[0].count).toBe(2);
    expect(summary.monthly[0].avgPrice).toBe(150000);
    expect(summary.byLocation).toHaveLength(2);
    expect(summary.byLocation[0].location).toBe('NYC');
  });

  test('reports limitation when there is not enough data', () => {
    const listings = [makeListing(), makeListing()];
    const summary = computeTrendSummary(listings);
    expect(summary.hasEnoughData).toBe(false);
    expect(summary.limitations.join(' ')).toMatch(/at least/i);
  });

  test('flags missing area data for price-per-sqft', () => {
    const listings = Array.from({ length: MINIMUM_LISTINGS_FOR_TRENDS }, () => makeListing({ area_sqft: 0 }));
    const summary = computeTrendSummary(listings);
    expect(summary.limitations.join(' ')).toMatch(/area/i);
  });

  test('empty dataset yields a safe empty summary', () => {
    const summary = computeTrendSummary([]);
    expect(summary.totalListings).toBe(0);
    expect(summary.averagePrice).toBe(0);
    expect(summary.monthly).toHaveLength(0);
  });
});
