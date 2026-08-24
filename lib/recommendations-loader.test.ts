import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock } from './test-helpers/mock-supabase';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import { getRecommendationsForUser } from './recommendations-loader';
import type { Listing } from './types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? Math.random().toString(36).slice(2),
    agency_id: 'agency-1',
    title: overrides.title ?? 'Property',
    description: overrides.description ?? 'Description',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? ['https://example.com/img.jpg'],
    status: 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    created_by: 'user-1',
    updated_by: 'user-1',
    amenities: overrides.amenities ?? [],
  };
}

describe('recommendations-loader', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getRecommendationsForUser', () => {
    test('returns empty recommendations when no signals exist', async () => {
      const candidates = [
        makeListing({ id: 'c1', price: 500000 }),
        makeListing({ id: 'c2', price: 600000 }),
      ];

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [], error: null }],
          recently_viewed: [{ data: [], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [], error: null }],
          listings: [{ data: candidates, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1');

      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.usedSignals).toBe(false);
    });

    test('derives profile from saved properties', async () => {
      const savedProperty = makeListing({ id: 'saved-1', price: 500000, location: 'NYC' });
      const candidates = [
        makeListing({ id: 'c1', price: 500000, location: 'NYC' }),
        makeListing({ id: 'c2', price: 900000, location: 'LA' }),
      ];

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [{ listing: savedProperty }], error: null }],
          recently_viewed: [{ data: [], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [], error: null }],
          listings: [{ data: candidates, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1');

      expect(result.profile.signalCount).toBe(1);
      expect(result.usedSignals).toBe(true);
      expect(result.profile.preferredLocations).toContain('nyc');
    });

    test('excludes already-interacted listings from recommendations', async () => {
      const savedProperty = makeListing({ id: 'saved-1', price: 500000 });
      const candidates = [
        makeListing({ id: 'saved-1', price: 500000 }),
        makeListing({ id: 'c2', price: 510000 }),
      ];

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [{ listing: savedProperty }], error: null }],
          recently_viewed: [{ data: [], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [], error: null }],
          listings: [{ data: candidates, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1');

      const hasExcluded = result.recommendations.some((r) => r.listing_id === 'saved-1');
      expect(hasExcluded).toBe(false);
    });

    test('respects the limit parameter', async () => {
      const candidates = Array.from({ length: 20 }, (_, i) =>
        makeListing({ id: `c${i}`, price: 400000 + i * 10000 })
      );

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [], error: null }],
          recently_viewed: [{ data: [], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [], error: null }],
          listings: [{ data: candidates, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1', 5);

      expect(result.recommendations.length).toBeLessThanOrEqual(5);
    });

    test('handles database error for candidates gracefully', async () => {
      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [], error: null }],
          recently_viewed: [{ data: [], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [], error: null }],
          listings: [{ data: null, error: { message: 'Connection failed' } }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1');

      expect(result.recommendations).toEqual([]);
      expect(result.profile).toBeDefined();
    });

    test('incorporates saved searches into profile', async () => {
      const candidates = [makeListing({ id: 'c1', price: 150000 })];

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [], error: null }],
          recently_viewed: [{ data: [], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [{ filters: { minPrice: 100000, maxPrice: 200000 } }], error: null }],
          listings: [{ data: candidates, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1');

       expect(result.profile.budgetMin).toBe(100000);
       expect(result.profile.budgetMax).toBe(200000);
     });

    test('attaches a deterministic explanation consistent with the match score', async () => {
      const savedProperty = makeListing({
        id: 'saved-1',
        price: 500000,
        location: 'NYC',
        bedrooms: 2,
        bathrooms: 1,
        amenities: ['pool'],
      });
      const candidates = [
        makeListing({ id: 'c1', price: 510000, location: 'NYC', bedrooms: 2, bathrooms: 1, amenities: ['pool'] }),
        makeListing({ id: 'c2', price: 500000, location: 'NYC', bedrooms: 2, bathrooms: 1, amenities: ['pool'] }),
      ];

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [{ data: [{ listing: savedProperty }], error: null }],
          recently_viewed: [{ data: [{ listing: savedProperty }], error: null }],
          inquiries: [{ data: [], error: null }],
          saved_searches: [{ data: [], error: null }],
          listings: [{ data: candidates, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getRecommendationsForUser('user-1', 'agency-1');

      expect(result.recommendations.length).toBeGreaterThan(0);
      for (const rec of result.recommendations) {
        expect(rec.explanation).toBeDefined();
        expect(rec.explanation!.matchScore).toBe(rec.match_score);
        expect(rec.explanation!.factors.length).toBeGreaterThan(0);
        expect(rec.explanation!.positiveReasons.length + rec.explanation!.negativeReasons.length).toBeGreaterThan(0);
      }
    });

    test('explanation is deterministic across repeated loads', async () => {
      const savedProperty = makeListing({ id: 'saved-1', price: 500000, location: 'NYC', bedrooms: 2, amenities: ['pool'] });
      const candidates = [makeListing({ id: 'c1', price: 490000, location: 'NYC', bedrooms: 2, amenities: ['pool'] })];

      const savedRow = { data: [{ listing: savedProperty }], error: null };
      const viewedRow = { data: [{ listing: savedProperty }], error: null };
      const emptyRow = { data: [], error: null };
      const listingsRow = { data: candidates, error: null };

      const mock = createSupabaseMock({
        responses: {
          saved_properties: [savedRow, savedRow],
          recently_viewed: [viewedRow, viewedRow],
          inquiries: [emptyRow, emptyRow],
          saved_searches: [emptyRow, emptyRow],
          listings: [listingsRow, listingsRow],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const runA = await getRecommendationsForUser('user-1', 'agency-1');
      const runB = await getRecommendationsForUser('user-1', 'agency-1');

      expect(runA.recommendations).toEqual(runB.recommendations);
      expect(runA.recommendations[0].explanation).toEqual(runB.recommendations[0].explanation);
    });
  });
});
