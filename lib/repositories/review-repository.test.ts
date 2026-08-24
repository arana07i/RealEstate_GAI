import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';
import { SupabaseReviewRepository } from './review-repository';

function query(data: unknown, error: { message: string } | null = null, count?: number): SupabaseMockResponse {
  return { data, error, count: count ?? (Array.isArray(data) ? data.length : null) };
}

describe('SupabaseReviewRepository', () => {
  beforeEach(() => vi.clearAllMocks());

  function repoWith(responses: Record<string, SupabaseMockResponse[]>) {
    const mock = createSupabaseMock({ responses });
    return new SupabaseReviewRepository(mock as never);
  }

  test('findAll returns reviews', async () => {
    const repo = repoWith({ reviews: [query([{ id: 'r1' }, { id: 'r2' }])] });
    expect(await repo.findAll()).toHaveLength(2);
  });

  test('findAll returns empty on error', async () => {
    const repo = repoWith({ reviews: [query(null, { message: 'err' })] });
    expect(await repo.findAll()).toEqual([]);
  });

  test('findAllPaginated returns totals', async () => {
    const repo = repoWith({ reviews: [query([{ id: 'r1' }], null, 5)] });
    const result = await repo.findAllPaginated({}, 'agency-1', { page: 1, pageSize: 12 });
    expect(result.data).toHaveLength(1);
    expect(result.totalRecords).toBe(5);
  });

  test('findById returns a review', async () => {
    const repo = repoWith({ reviews: [query({ id: 'r1' })] });
    expect((await repo.findById('r1'))?.id).toBe('r1');
  });

  test('findById returns null on error', async () => {
    const repo = repoWith({ reviews: [query(null, { message: 'err' })] });
    expect(await repo.findById('r1')).toBeNull();
  });

  test('create inserts a review', async () => {
    const repo = repoWith({
      listings: [query({ id: 'l1' })],
      reviews: [query({ id: 'r1', rating: 5 })],
    });
    const result = await repo.create({ listing_id: 'l1', user_id: 'u1', rating: 5 }, 'agency-1');
    expect(result?.rating).toBe(5);
  });

  test('create returns null when agency check fails', async () => {
    const repo = repoWith({ listings: [query(null, { message: 'No rows' })] });
    expect(await repo.create({ listing_id: 'l1', user_id: 'u1', rating: 5 }, 'agency-1')).toBeNull();
  });

  test('delete returns true on success', async () => {
    const repo = repoWith({
      reviews: [query({ listings: { agency_id: 'agency-1' } }), query(null)],
    });
    expect(await repo.delete('r1', 'agency-1')).toBe(true);
  });

  test('delete returns false when agency check fails', async () => {
    const repo = repoWith({ reviews: [query({ listings: { agency_id: 'other' } })] });
    expect(await repo.delete('r1', 'agency-1')).toBe(false);
  });
});
