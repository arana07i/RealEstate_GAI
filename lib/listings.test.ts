import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock } from './test-helpers/mock-supabase';
import type { Listing } from './types';

vi.mock('@/lib/supabase/server');
vi.mock('@/lib/supabase/static');

import { createClient } from '@/lib/supabase/server';
import { createStaticClient } from '@/lib/supabase/static';

import {
  getListings,
  getAllListingsAdmin,
  getListingById,
  getListingByIdAdmin,
  getListingIds,
  getAdminStats,
} from './listings';

function mockListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? 'listing-1',
    agency_id: 'agency-1',
    title: overrides.title ?? 'Test Property',
    description: overrides.description ?? 'A lovely property',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? ['img1.jpg'],
    status: overrides.status ?? 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: overrides.draft ?? false,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    created_by: 'u',
    updated_by: 'u',
    amenities: overrides.amenities ?? [],
    ...overrides,
  } as Listing;
}

function setup(rows: Record<string, unknown[]>, counts: Record<string, number> = {}) {
  const mock = createSupabaseMock({
    responses: Object.fromEntries(
      Object.entries(rows).map(([table, data]) => [
        table,
        [{ data, error: null, count: counts[table] ?? data.length }],
      ])
    ),
  });
  vi.mocked(createStaticClient).mockReturnValue(mock as never);
  vi.mocked(createClient).mockResolvedValue(mock as never);
  return mock;
}

describe('listings data access', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getListings (search/filter)', () => {
    test('returns paginated active, non-draft listings by default', async () => {
      const rows = [mockListing({ id: 'a' }), mockListing({ id: 'b', title: 'Villa' })];
      setup({ listings: rows }, { listings: 2 });

      const result = await getListings({}, 'agency-1', 1, 12);

      expect(result.data).toHaveLength(2);
      expect(result.totalRecords).toBe(2);
      expect(result.totalPages).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(12);
    });

    test('builds filters without throwing for price/bedroom/location/featured', async () => {
      const rows = [mockListing({ id: 'a', price: 400000, bedrooms: 3, location: 'Brooklyn', featured: true })];
      const mock = setup({ listings: rows }, { listings: 1 });

      await getListings(
        { minPrice: 300000, maxPrice: 500000, bedrooms: 3, location: 'Brooklyn', featured: true },
        'agency-1',
        2,
        10
      );

      expect(mock.from).toBeTypeOf('function');
    });

    test('clamps page size to a maximum of 100', async () => {
      setup({ listings: [] }, { listings: 0 });
      const result = await getListings({}, 'agency-1', 1, 500);
      expect(result.pageSize).toBe(100);
    });

    test('returns empty result set when the query errors', async () => {
      const mock = createSupabaseMock({
        responses: { listings: [{ data: null, error: { message: 'boom' }, count: 0 }] },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getListings({}, 'agency-1');
      expect(result.data).toEqual([]);
      expect(result.totalRecords).toBe(0);
    });
  });

  describe('getAllListingsAdmin', () => {
    test('returns all listings for admin without draft filter', async () => {
      const rows = [mockListing({ id: 'a' }), mockListing({ id: 'b', draft: true })];
      setup({ listings: rows }, { listings: 2 });

      const result = await getAllListingsAdmin('agency-1');
      expect(result.data).toHaveLength(2);
    });
  });

  describe('getListingById', () => {
    test('returns a single listing', async () => {
      const mock = createSupabaseMock({
        responses: { listings: [{ data: mockListing({ id: 'x' }), error: null }] },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const listing = await getListingById('x', 'agency-1');
      expect(listing?.id).toBe('x');
    });

    test('returns null when the listing is missing', async () => {
      const mock = createSupabaseMock({
        responses: { listings: [{ data: null, error: { message: 'Not found' } }] },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const listing = await getListingById('missing', 'agency-1');
      expect(listing).toBeNull();
    });
  });

  describe('getListingByIdAdmin', () => {
    test('returns listing without draft restriction', async () => {
      const mock = createSupabaseMock({
        responses: { listings: [{ data: mockListing({ id: 'y', draft: true }), error: null }] },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const listing = await getListingByIdAdmin('y', 'agency-1');
      expect(listing?.id).toBe('y');
    });
  });

  describe('getListingIds', () => {
    test('returns ids of active, non-draft listings', async () => {
      const mock = createSupabaseMock({
        responses: {
          listings: [{ data: [{ id: 'a' }, { id: 'b' }], error: null }],
        },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const ids = await getListingIds('agency-1');
      expect(ids).toEqual(['a', 'b']);
    });

    test('returns empty array when static client is unavailable', async () => {
      vi.mocked(createStaticClient).mockReturnValue(null as never);
      const ids = await getListingIds('agency-1');
      expect(ids).toEqual([]);
    });

    test('logs and returns empty on error', async () => {
      const mock = createSupabaseMock({
        responses: { listings: [{ data: null, error: { message: 'db down' } }] },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const ids = await getListingIds('agency-1');
      expect(ids).toEqual([]);
    });
  });

  describe('getAdminStats', () => {
    test('aggregates total, active and sold counts via counts', async () => {
      const mock = createSupabaseMock({
        responses: {
          listings: [
            { data: null, error: null, count: 12 },
            { data: null, error: null, count: 7 },
            { data: null, error: null, count: 3 },
          ],
        },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const stats = await getAdminStats('agency-1');
      expect(stats).toEqual({ total: 12, active: 7, sold: 3 });
    });

    test('returns zeros when count queries fail', async () => {
      const mock = createSupabaseMock({
        responses: {
          listings: [
            { data: null, error: { message: 'err' }, count: 0 },
            { data: null, error: { message: 'err' }, count: 0 },
            { data: null, error: { message: 'err' }, count: 0 },
          ],
        },
      });
      vi.mocked(createStaticClient).mockReturnValue(mock as never);
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const stats = await getAdminStats('agency-1');
      expect(stats).toEqual({ total: 0, active: 0, sold: 0 });
    });
  });
});
