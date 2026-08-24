import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock } from './test-helpers/mock-supabase';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import { getAgencyBySlug, getAgencyById, createAgency, updateAgency } from './agency';
import type { Agency } from './types';

function mockAgency(overrides: Partial<Agency> = {}): Agency {
  return {
    id: overrides.id ?? 'agency-1',
    name: overrides.name ?? 'Test Agency',
    slug: overrides.slug ?? 'test-agency',
    email: overrides.email ?? 'agency@example.com',
    phone: overrides.phone ?? null,
    address: overrides.address ?? null,
    logo_url: overrides.logo_url ?? null,
    primary_color: overrides.primary_color ?? null,
    secondary_color: overrides.secondary_color ?? null,
    timezone: overrides.timezone ?? 'UTC',
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    subscription_tier: overrides.subscription_tier ?? 'starter',
    subscription_status: overrides.subscription_status ?? 'trialing',
    trial_ends_at: overrides.trial_ends_at ?? null,
    stripe_customer_id: overrides.stripe_customer_id ?? null,
  };
}

describe('agency data access', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getAgencyBySlug', () => {
    test('returns agency when found', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: mockAgency({ slug: 'acme-realty' }), error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getAgencyBySlug('acme-realty');
      expect(result?.slug).toBe('acme-realty');
      expect(result?.name).toBe('Test Agency');
    });

    test('returns null on error', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: null, error: { message: 'Not found' } }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getAgencyBySlug('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('getAgencyById', () => {
    test('returns agency when found', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: mockAgency({ id: 'agency-42' }), error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getAgencyById('agency-42');
      expect(result?.id).toBe('agency-42');
    });

    test('returns null on error', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: null, error: { message: 'Not found' } }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await getAgencyById('missing');
      expect(result).toBeNull();
    });
  });

  describe('createAgency', () => {
    test('creates agency with trial defaults', async () => {
      const mockAgencyData = mockAgency({
        id: 'new-agency',
        name: 'New Realty',
        subscription_tier: 'starter',
        subscription_status: 'trialing',
        trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      });
      const mock = createSupabaseMock({
        responses: {
          agencies: [
            {
              data: mockAgencyData,
              error: null,
            },
          ],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await createAgency({
        name: 'New Realty',
        slug: 'new-realty',
        email: 'new@example.com',
        phone: null,
        address: null,
        logo_url: null,
        primary_color: null,
        secondary_color: null,
        timezone: 'UTC',
      });
      expect(result?.id).toBe('new-agency');
      expect(result?.subscription_tier).toBe('starter');
      expect(result?.subscription_status).toBe('trialing');
      expect(result?.trial_ends_at).toBeTruthy();
    });

    test('returns null on insert error', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: null, error: { message: 'Duplicate slug' } }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await createAgency({
        name: 'Duplicate',
        slug: 'duplicate',
        email: 'dup@example.com',
        phone: null,
        address: null,
        logo_url: null,
        primary_color: null,
        secondary_color: null,
        timezone: 'UTC',
      });
      expect(result).toBeNull();
    });
  });

  describe('updateAgency', () => {
    test('returns updated agency', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [
            {
              data: mockAgency({ id: 'agency-1', name: 'Updated Name' }),
              error: null,
            },
          ],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await updateAgency('agency-1', { name: 'Updated Name' });
      expect(result?.name).toBe('Updated Name');
    });

    test('returns null on update error', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: null, error: { message: 'Update failed' } }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      const result = await updateAgency('agency-1', { name: 'Fail' });
      expect(result).toBeNull();
    });
  });
});
