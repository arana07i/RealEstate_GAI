import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';
import type { Role } from '@/lib/types';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import { SupabaseRoleRepository } from './role-repository';

function query(data: unknown, error: { message: string } | null = null, count?: number): SupabaseMockResponse {
  return { data, error, count: count ?? (Array.isArray(data) ? data.length : null) };
}

describe('SupabaseRoleRepository', () => {
  beforeEach(() => vi.clearAllMocks());

  function repoWith(responses: Record<string, SupabaseMockResponse[]>) {
    const mock = createSupabaseMock({ responses });
    vi.mocked(createClient).mockResolvedValue(mock as never);
    return new SupabaseRoleRepository();
  }

  describe('findAll', () => {
    test('returns roles', async () => {
      const repo = repoWith({ roles: [query([{ id: 'r1', name: 'agent' }])] });
      expect(await repo.findAll()).toHaveLength(1);
    });
    test('returns empty on error', async () => {
      const repo = repoWith({ roles: [query(null, { message: 'err' })] });
      expect(await repo.findAll()).toEqual([]);
    });
  });

  describe('findById / findByName', () => {
    test('findById returns the role', async () => {
      const repo = repoWith({ roles: [query({ id: 'r1', name: 'agent' })] });
      expect((await repo.findById('r1'))?.name).toBe('agent');
    });
    test('findById returns null on error', async () => {
      const repo = repoWith({ roles: [query(null, { message: 'err' })] });
      expect(await repo.findById('r1')).toBeNull();
    });
    test('findByName returns the role', async () => {
      const repo = repoWith({ roles: [query({ id: 'r1', name: 'agent' })] });
      expect((await repo.findByName('agent'))?.id).toBe('r1');
    });
  });

  describe('create / update / delete', () => {
    test('create returns the new role', async () => {
      const repo = repoWith({ roles: [query({ id: 'r2', name: 'viewer' })] });
      const result = await repo.create({ name: 'viewer', description: 'viewer role' } as Omit<Role, 'id' | 'created_at'>);
      expect(result?.id).toBe('r2');
    });
    test('create returns null on error', async () => {
      const repo = repoWith({ roles: [query(null, { message: 'err' })] });
      const result = await repo.create({ name: 'viewer', description: 'viewer role' } as Omit<Role, 'id' | 'created_at'>);
      expect(result).toBeNull();
    });
    test('update returns the updated role', async () => {
      const repo = repoWith({ roles: [query({ id: 'r1', name: 'viewer' })] });
      expect((await repo.update('r1', { name: 'viewer' }))?.name).toBe('viewer');
    });
    test('delete returns true on success', async () => {
      const repo = repoWith({ roles: [query(null)] });
      expect(await repo.delete('r1')).toBe(true);
    });
    test('delete returns false on error', async () => {
      const repo = repoWith({ roles: [query(null, { message: 'err' })] });
      expect(await repo.delete('r1')).toBe(false);
    });
  });

  describe('permissions', () => {
    test('getAllPermissions returns permissions', async () => {
      const repo = repoWith({ permissions: [query([{ id: 'p1', name: 'manage' }])] });
      expect(await repo.getAllPermissions()).toHaveLength(1);
    });
    test('getRolePermissions maps nested permissions', async () => {
      const repo = repoWith({ role_permissions: [query([{ permissions: { id: 'p1', name: 'manage' } }])] });
      const result = await repo.getRolePermissions('r1');
      expect(result[0].name).toBe('manage');
    });
    test('getRolePermissions returns empty on error', async () => {
      const repo = repoWith({ role_permissions: [query(null, { message: 'err' })] });
      expect(await repo.getRolePermissions('r1')).toEqual([]);
    });
    test('assignPermission returns true on success', async () => {
      const repo = repoWith({ role_permissions: [query(null)] });
      expect(await repo.assignPermission('r1', 'p1')).toBe(true);
    });
    test('assignPermission returns false on error', async () => {
      const repo = repoWith({ role_permissions: [query(null, { message: 'err' })] });
      expect(await repo.assignPermission('r1', 'p1')).toBe(false);
    });
    test('removePermission returns true on success', async () => {
      const repo = repoWith({ role_permissions: [query(null)] });
      expect(await repo.removePermission('r1', 'p1')).toBe(true);
    });
  });
});
