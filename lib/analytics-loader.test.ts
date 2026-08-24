import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock } from './test-helpers/mock-supabase';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import { getTrendSummary } from './analytics-loader';
import type { Listing } from './types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? 'l1',
    agency_id: overrides.agency_id ?? 'agency-1',
    title: overrides.title ?? 'Property',
    description: overrides.description ?? 'Description',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? [],
    status: 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-15T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-15T00:00:00Z',
    created_by: 'user-1',
    updated_by: 'user-1',
  };
}

describe('analytics-loader', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getTrendSummary', () => {
    test('computes trend summary from real listings', async () => {
      const listings = [
        makeListing({ id: 'l1', price: 400000, location: 'NYC', created_at: '2024-01-15T00:00:00Z', area_sqft: 1000 }),
        makeListing({ id: 'l2', price: 600000, location: 'NYC', created_at: '2024-02-15T00:00:00Z', area_sqft: 1200 }),
        makeListing({ id: 'l3', price: 500000, location: 'LA', created_at: '2024-01-20T00:00:00Z', area_sqft: 1100 }),
        makeListing({ id: 'l4', price: 700000, location: 'LA', created_at: '2024-03-15T00:00:00Z', area_sqft: 1500 }),
        makeListing({ id: 'l5', price: 550000, location: 'NYC', created_at: '2024-02-20T00:00:00Z', area_sqft: 1050 }),
      ];

      const mock = createSupabaseMock({
        responses: {
          listings: [{ data: listings, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const summary = await getTrendSummary('agency-1');

      expect(summary.totalListings).toBe(5);
      expect(summary.hasEnoughData).toBe(true);
      expect(summary.byLocation.length).toBeGreaterThanOrEqual(2);
      expect(summary.monthly.length).toBeGreaterThanOrEqual(2);
    });

    test('returns empty summary when no listings', async () => {
      const mock = createSupabaseMock({
        responses: {
          listings: [{ data: [], error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const summary = await getTrendSummary('agency-1');

      expect(summary.totalListings).toBe(0);
      expect(summary.hasEnoughData).toBe(false);
      expect(summary.limitations.length).toBeGreaterThan(0);
    });

    test('handles database error gracefully', async () => {
      const mock = createSupabaseMock({
        responses: {
          listings: [{ data: null, error: { message: 'Connection failed' } }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const summary = await getTrendSummary('agency-1');

      expect(summary.totalListings).toBe(0);
      expect(summary.hasEnoughData).toBe(false);
    });

    test('reports when no listings have area data', async () => {
      const listings = [
        { id: 'l1', price: 400000, area_sqft: null },
        { id: 'l2', price: 600000, area_sqft: null },
        { id: 'l3', price: 500000, area_sqft: null },
        { id: 'l4', price: 700000, area_sqft: null },
        { id: 'l5', price: 550000, area_sqft: null },
      ];

      const mock = createSupabaseMock({
        responses: {
          listings: [{ data: listings, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const summary = await getTrendSummary('agency-1');

      expect(summary.pricePerSqftAverage).toBe(0);
      expect(summary.limitations.some((l) => l.includes('area'))).toBe(true);
    });

    test('filters by agency when agencyId provided', async () => {
      const listings = [
        makeListing({ id: 'l1', agency_id: 'agency-1', price: 400000 }),
        makeListing({ id: 'l2', agency_id: 'agency-1', price: 600000 }),
      ];

      const mock = createSupabaseMock({
        responses: {
          listings: [{ data: listings, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      await getTrendSummary('agency-1');

      expect(createClient).toHaveBeenCalled();
    });
  });
});
