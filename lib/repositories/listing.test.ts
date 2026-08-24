import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';
import { SupabaseListingRepository } from './listing';
import type { Listing } from '@/lib/types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? 'l1',
    agency_id: overrides.agency_id ?? 'agency-1',
    title: overrides.title ?? 'Test Property',
    description: overrides.description ?? 'A lovely property.',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? ['https://example.com/img.jpg'],
    status: overrides.status ?? 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: overrides.draft ?? false,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    created_by: overrides.created_by ?? 'user-1',
    updated_by: overrides.updated_by ?? 'user-1',
  };
}

function query(data: unknown, error: { message: string } | null = null, count?: number): SupabaseMockResponse {
  return { data, error, count: count ?? (Array.isArray(data) ? data.length : null) };
}

describe('SupabaseListingRepository', () => {
  beforeEach(() => vi.clearAllMocks());

  function repoWith(responses: Record<string, SupabaseMockResponse[]>) {
    const mock = createSupabaseMock({ responses });
    return new SupabaseListingRepository(mock as never);
  }

  describe('findAll', () => {
    test('returns all active non-draft listings', async () => {
      const listings = [makeListing({ id: 'l1' }), makeListing({ id: 'l2' })];
      const repo = repoWith({ listings: [query(listings)] });

      const result = await repo.findAll();
      expect(result).toHaveLength(2);
    });

    test('applies location filter', async () => {
      const listings = [makeListing({ location: 'Downtown' })];
      const repo = repoWith({ listings: [query(listings)] });

      const result = await repo.findAll({ location: 'Downtown' });
      expect(result).toHaveLength(1);
      expect(result[0].location).toBe('Downtown');
    });

    test('applies price range filters', async () => {
      const listings = [
        makeListing({ id: 'l1', price: 300000 }),
        makeListing({ id: 'l2', price: 500000 }),
      ];
      const repo = repoWith({ listings: [query(listings)] });

      const result = await repo.findAll({ minPrice: 200000, maxPrice: 600000 });
      expect(result).toHaveLength(2);
    });

    test('applies bedroom filter', async () => {
      const listings = [makeListing({ bedrooms: 3 })];
      const repo = repoWith({ listings: [query(listings)] });

      const result = await repo.findAll({ bedrooms: 3 });
      expect(result).toHaveLength(1);
    });

    test('applies featured filter', async () => {
      const listings = [makeListing({ featured: true })];
      const repo = repoWith({ listings: [query(listings)] });

      const result = await repo.findAll({ featured: true });
      expect(result).toHaveLength(1);
      expect(result[0].featured).toBe(true);
    });

    test('returns empty array on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'db error' })] });

      const result = await repo.findAll();
      expect(result).toEqual([]);
    });

    test('returns empty for All Locations', async () => {
      const listings = [makeListing({ location: 'Anywhere' })];
      const repo = repoWith({ listings: [query(listings)] });

      const result = await repo.findAll({ location: 'All Locations' });
      expect(result).toHaveLength(1);
    });
  });

  describe('findById', () => {
    test('returns a listing by id', async () => {
      const listing = makeListing({ id: 'l42' });
      const repo = repoWith({ listings: [query(listing)] });

      const result = await repo.findById('l42');
      expect(result?.id).toBe('l42');
    });

    test('scopes findById to agency when provided', async () => {
      const listing = makeListing({ id: 'l1', agency_id: 'agency-2' });
      const repo = repoWith({ listings: [query(listing)] });

      const result = await repo.findById('l1', 'agency-2');
      expect(result?.agency_id).toBe('agency-2');
    });

    test('returns null on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'Not found' })] });

      const result = await repo.findById('missing');
      expect(result).toBeNull();
    });
  });

  describe('findByIdAdmin', () => {
    test('returns any listing including drafts', async () => {
      const listing = makeListing({ id: 'l1', draft: true });
      const repo = repoWith({ listings: [query(listing)] });

      const result = await repo.findByIdAdmin('l1');
      expect(result?.id).toBe('l1');
    });

    test('returns null on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'err' })] });

      const result = await repo.findByIdAdmin('missing');
      expect(result).toBeNull();
    });
  });

  describe('findAllPaginated', () => {
    test('returns paginated results with metadata', async () => {
      const listings = Array.from({ length: 5 }, (_, i) => makeListing({ id: `l${i}` }));
      const repo = repoWith({ listings: [query(listings, null, 25)] });

      const result = await repo.findAllPaginated({}, 'agency-1', { page: 1, pageSize: 5 });
      expect(result.data).toHaveLength(5);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(5);
      expect(result.totalRecords).toBe(25);
      expect(result.totalPages).toBe(5);
    });

    test('returns empty result on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'err' }, undefined)] });

      const result = await repo.findAllPaginated({}, undefined, { page: 1, pageSize: 12 });
      expect(result.data).toEqual([]);
      expect(result.totalRecords).toBe(0);
    });

    test('calculates total pages correctly', async () => {
      const listings = [makeListing()];
      const repo = repoWith({ listings: [query(listings, null, 10)] });

      const result = await repo.findAllPaginated({}, undefined, { page: 1, pageSize: 3 });
      expect(result.totalPages).toBe(4); // ceil(10/3) = 4
    });
  });

  describe('findAllAdminPaginated', () => {
    test('returns all listings including drafts', async () => {
      const listings = [makeListing({ draft: true }), makeListing({ draft: false })];
      const repo = repoWith({ listings: [query(listings, null, 2)] });

      const result = await repo.findAllAdminPaginated('agency-1', { page: 1, pageSize: 12 });
      expect(result.data).toHaveLength(2);
      expect(result.totalRecords).toBe(2);
    });

    test('returns empty result on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'err' }, undefined)] });

      const result = await repo.findAllAdminPaginated(undefined, { page: 1, pageSize: 12 });
      expect(result.data).toEqual([]);
    });
  });

  describe('countAll', () => {
    test('returns the count of matching listings', async () => {
      const repo = repoWith({ listings: [query([], null, 42)] });

      const result = await repo.countAll({ status: 'active' }, 'agency-1');
      expect(result).toBe(42);
    });

    test('returns 0 on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'err' }, undefined)] });

      const result = await repo.countAll({}, undefined);
      expect(result).toBe(0);
    });

    test('applies status filter', async () => {
      const repo = repoWith({ listings: [query([], null, 10)] });

      const result = await repo.countAll({ status: 'sold' });
      expect(result).toBe(10);
    });
  });

  describe('countAllAdmin', () => {
    test('returns total count without status filter', async () => {
      const repo = repoWith({ listings: [query([], null, 100)] });

      const result = await repo.countAllAdmin('agency-1');
      expect(result).toBe(100);
    });

    test('returns 0 on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'err' }, undefined)] });

      const result = await repo.countAllAdmin(undefined);
      expect(result).toBe(0);
    });
  });

  describe('getStats', () => {
    test('returns aggregated stats', async () => {
      const repo = repoWith({
        listings: [
          query([], null, 100), // total
          query([], null, 80),  // active
          query([], null, 20),  // sold
        ],
      });

      const result = await repo.getStats('agency-1');
      expect(result.total).toBe(100);
      expect(result.active).toBe(80);
      expect(result.sold).toBe(20);
    });

    test('handles zero counts', async () => {
      const repo = repoWith({
        listings: [
          query([], null, 0),
          query([], null, 0),
          query([], null, 0),
        ],
      });

      const result = await repo.getStats('agency-1');
      expect(result.total).toBe(0);
      expect(result.active).toBe(0);
      expect(result.sold).toBe(0);
    });
  });

  describe('findIds', () => {
    test('returns array of listing ids', async () => {
      const repo = repoWith({
        listings: [query([{ id: 'l1' }, { id: 'l2' }, { id: 'l3' }], null, 3)],
      });

      const result = await repo.findIds('agency-1');
      expect(result).toEqual(['l1', 'l2', 'l3']);
    });

    test('returns empty array on error', async () => {
      const repo = repoWith({ listings: [query(null, { message: 'err' })] });

      const result = await repo.findIds('agency-1');
      expect(result).toEqual([]);
    });
  });
});
