import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';
import { SupabaseAgencyRepository } from './agency';

function query(data: unknown, error: { message: string } | null = null): SupabaseMockResponse {
  return { data, error, count: Array.isArray(data) ? data.length : null };
}

describe('SupabaseAgencyRepository', () => {
  beforeEach(() => vi.clearAllMocks());

  function repoWith(responses: Record<string, SupabaseMockResponse[]>) {
    const mock = createSupabaseMock({ responses });
    return new SupabaseAgencyRepository(mock as never);
  }

  test('findById returns the agency', async () => {
    const repo = repoWith({ agencies: [query({ id: 'a1', name: 'Acme' })] });
    expect((await repo.findById('a1'))?.name).toBe('Acme');
  });

  test('findById returns null on error', async () => {
    const repo = repoWith({ agencies: [query(null, { message: 'err' })] });
    expect(await repo.findById('a1')).toBeNull();
  });

  test('findBySlug returns the agency', async () => {
    const repo = repoWith({ agencies: [query({ id: 'a1', slug: 'acme' })] });
    expect((await repo.findBySlug('acme'))?.id).toBe('a1');
  });

  test('create sets subscription defaults', async () => {
    const repo = repoWith({ agencies: [query({ id: 'a1', subscription_tier: 'starter', subscription_status: 'trialing' })] });
    const result = await repo.create({ name: 'Acme', slug: 'acme' } as never);
    expect(result?.subscription_tier).toBe('starter');
    expect(result?.subscription_status).toBe('trialing');
  });

  test('create returns null on error', async () => {
    const repo = repoWith({ agencies: [query(null, { message: 'dup' })] });
    expect(await repo.create({ name: 'Acme', slug: 'acme' } as never)).toBeNull();
  });

  test('update returns the updated agency', async () => {
    const repo = repoWith({ agencies: [query({ id: 'a1', name: 'Renamed' })] });
    expect((await repo.update('a1', { name: 'Renamed' }))?.name).toBe('Renamed');
  });
});
