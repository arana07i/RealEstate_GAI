import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock } from '@/lib/test-helpers/mock-supabase';
import type { Profile } from '@/lib/types';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import { SupabaseUserRepository } from './user-repository';

function mockProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: overrides.id ?? 'user-1',
    agency_id: overrides.agency_id ?? 'agency-1',
    email: overrides.email ?? 'user@example.com',
    full_name: overrides.full_name ?? 'Test User',
    avatar_url: overrides.avatar_url ?? null,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    ...overrides,
  } as Profile;
}

describe('SupabaseUserRepository', () => {
  beforeEach(() => vi.clearAllMocks());

  function repoWith(responses: Record<string, ReturnType<typeof responseList>>) {
    const mock = createSupabaseMock({ responses: responses as never });
    vi.mocked(createClient).mockResolvedValue(mock as never);
    return new SupabaseUserRepository();
  }

  function responseList(rows: unknown, error: { message: string } | null = null, count?: number) {
    return [{ data: rows, error, count: count ?? (Array.isArray(rows) ? rows.length : null) }];
  }

  // A single query response whose `data` is `row` (already an array of rows).
  function query(row: unknown, error: { message: string } | null = null) {
    return { data: row, error, count: Array.isArray(row) ? row.length : null };
  }

  describe('findById', () => {
    test('returns the profile when found', async () => {
      const repo = repoWith({ profiles: responseList(mockProfile()) });
      const result = await repo.findById('user-1');
      expect(result?.id).toBe('user-1');
    });

    test('returns null on error', async () => {
      const repo = repoWith({ profiles: responseList(null, { message: 'err' }) });
      expect(await repo.findById('user-1')).toBeNull();
    });
  });

  describe('findByEmail', () => {
    test('returns the matching profile', async () => {
      const repo = repoWith({ profiles: responseList(mockProfile({ email: 'a@b.com' })) });
      const result = await repo.findByEmail('a@b.com');
      expect(result?.email).toBe('a@b.com');
    });

    test('returns null on error', async () => {
      const repo = repoWith({ profiles: responseList(null, { message: 'err' }) });
      expect(await repo.findByEmail('a@b.com')).toBeNull();
    });
  });

  describe('findByAgency', () => {
    test('returns profiles for the agency', async () => {
      const repo = repoWith({ profiles: responseList([mockProfile(), mockProfile({ id: 'u2' })]) });
      const result = await repo.findByAgency('agency-1');
      expect(result).toHaveLength(2);
    });

    test('returns empty on error', async () => {
      const repo = repoWith({ profiles: responseList(null, { message: 'err' }) });
      expect(await repo.findByAgency('agency-1')).toEqual([]);
    });
  });

  describe('create', () => {
    test('returns the created profile', async () => {
      const repo = repoWith({ profiles: responseList(mockProfile({ email: 'new@b.com' })) });
      const result = await repo.create({ email: 'new@b.com', agency_id: 'agency-1' } as never);
      expect(result?.email).toBe('new@b.com');
    });

    test('returns null on insert error', async () => {
      const repo = repoWith({ profiles: responseList(null, { message: 'duplicate' }) });
      const result = await repo.create({ email: 'new@b.com', agency_id: 'agency-1' } as never);
      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    test('returns the updated profile', async () => {
      const repo = repoWith({ profiles: responseList(mockProfile({ full_name: 'Renamed' })) });
      const result = await repo.update('user-1', { full_name: 'Renamed' });
      expect(result?.full_name).toBe('Renamed');
    });

    test('returns null on error', async () => {
      const repo = repoWith({ profiles: responseList(null, { message: 'err' }) });
      expect(await repo.update('user-1', { full_name: 'x' })).toBeNull();
    });
  });

  describe('delete', () => {
    test('returns true on success', async () => {
      const repo = repoWith({ profiles: responseList(null) });
      expect(await repo.delete('user-1')).toBe(true);
    });

    test('returns false on error', async () => {
      const repo = repoWith({ profiles: responseList(null, { message: 'err' }) });
      expect(await repo.delete('user-1')).toBe(false);
    });
  });

  describe('assignRole / removeRole', () => {
    test('assignRole returns true on success', async () => {
      const repo = repoWith({ user_roles: responseList(null) });
      expect(await repo.assignRole('user-1', 'role-1', 'agency-1')).toBe(true);
    });

    test('assignRole returns false on error', async () => {
      const repo = repoWith({ user_roles: responseList(null, { message: 'err' }) });
      expect(await repo.assignRole('user-1', 'role-1', 'agency-1')).toBe(false);
    });

    test('removeRole returns true on success', async () => {
      const repo = repoWith({ user_roles: responseList(null) });
      expect(await repo.removeRole('user-1', 'role-1', 'agency-1')).toBe(true);
    });
  });

  describe('getUserWithRole', () => {
    test('builds a user with role and permissions', async () => {
      const roleRow = {
        role_id: 'role-1',
        agency_id: 'agency-1',
        roles: { name: 'agency_admin' },
      };
      const permRow = { permissions: { name: 'manage_listings' } };
      const repo = repoWith({
        profiles: responseList(mockProfile()),
        user_roles: responseList([roleRow]),
        role_permissions: responseList([permRow]),
      });
      const result = await repo.getUserWithRole('user-1');
      expect(result?.role).toBe('agency_admin');
      expect(result?.permissions).toContain('manage_listings');
    });

    test('returns null when profile missing', async () => {
      const repo = repoWith({ profiles: responseList(null) });
      expect(await repo.getUserWithRole('user-1')).toBeNull();
    });

    test('returns null when no role assigned', async () => {
      const repo = repoWith({ profiles: responseList(mockProfile()), user_roles: responseList([]) });
      expect(await repo.getUserWithRole('user-1')).toBeNull();
    });
  });

  describe('getAllUsers', () => {
    test('returns users with resolved roles', async () => {
      const roleRow = { role_id: 'role-1', agency_id: 'agency-1', roles: { name: 'agent' } };
      const permRow = { permissions: { name: 'view_leads' } };
      const repo = repoWith({
        profiles: responseList([mockProfile({ id: 'u1' }), mockProfile({ id: 'u2' })]),
        user_roles: [query([roleRow]), query([roleRow])],
        role_permissions: [query([permRow]), query([permRow])],
      });
      const result = await repo.getAllUsers('agency-1');
      expect(result).toHaveLength(2);
      expect(result[0].role).toBe('agent');
      expect(result[0].permissions).toContain('view_leads');
    });

    test('returns empty when no profiles', async () => {
      const repo = repoWith({ profiles: responseList([]) });
      expect(await repo.getAllUsers('agency-1')).toEqual([]);
    });

    test('skips profiles without roles', async () => {
      const repo = repoWith({
        profiles: responseList([mockProfile({ id: 'u1' }), mockProfile({ id: 'u2' })]),
        user_roles: [query([]), query([])],
      });
      const result = await repo.getAllUsers('agency-1');
      expect(result).toEqual([]);
    });
  });
});
