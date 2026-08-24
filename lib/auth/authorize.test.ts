import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';
import type { UserWithRole } from '@/lib/types';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import {
  ForbiddenError,
  UnauthorizedError,
  getAuthenticatedUser,
  getCurrentUser,
  getAuthContext,
  requireRole,
  requirePermission,
  hasRole,
  hasPermission,
  canManageListings,
  canEditListing,
  canDeleteListing,
  canManageInquiries,
  canUpdateInquiryStatus,
  canManageUsers,
  canManageBilling,
  canViewAnalytics,
  canManageSettings,
  canViewAuditLogs,
  canManageLeads,
  canViewLeads,
  canManageReviews,
  assertSameAgency,
  isSameAgency,
} from './authorize';

function query(data: unknown, error: { message: string } | null = null): SupabaseMockResponse {
  return { data, error, count: Array.isArray(data) ? data.length : null };
}

function makeUser(overrides: Partial<UserWithRole> = {}): UserWithRole {
  return {
    id: 'user-1',
    agency_id: 'agency-1',
    email: 'u@example.com',
    full_name: 'User',
    avatar_url: null,
    created_at: '',
    updated_at: '',
    role: 'agency_admin',
    permissions: [],
    ...overrides,
  } as UserWithRole;
}

function mockRequest(pathname = '/admin') {
  return { nextUrl: { pathname } } as unknown as import('next/server').NextRequest;
}

beforeEach(() => vi.clearAllMocks());

async function setupAuth(opts: {
  user?: { id: string; email?: string } | null;
  authError?: { message: string } | null;
  profile?: unknown;
  profileError?: { message: string } | null;
  roles?: unknown[];
  permissions?: unknown[];
}) {
  const authUser = opts.user !== undefined ? opts.user : { id: 'user-1', email: 'u@example.com' };
  const mock = createSupabaseMock({
    user: authUser,
    authError: opts.authError ?? null,
    responses: {
      profiles: [query(opts.profile ?? { id: 'user-1', agency_id: 'agency-1' }, opts.profileError ?? null)],
      user_roles: [query(opts.roles ?? [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
      role_permissions: [query(opts.permissions ?? [])],
    },
  });
  vi.mocked(createClient).mockResolvedValue(mock as never);
  return mock;
}

describe('authentication', () => {
  test('getAuthenticatedUser throws when no authenticated user', async () => {
    await setupAuth({ user: null });
    await expect(getAuthenticatedUser(mockRequest())).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test('getAuthenticatedUser throws when auth errors', async () => {
    await setupAuth({ authError: { message: 'invalid token' } });
    await expect(getAuthenticatedUser(mockRequest())).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test('getAuthenticatedUser resolves role and permissions', async () => {
    await setupAuth({
      user: { id: 'user-1' },
      roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agent' } }],
      permissions: [{ permissions: { name: 'manage_listings' } }],
    });
    const user = await getAuthenticatedUser(mockRequest());
    expect(user.role).toBe('agent');
    expect(user.permissions).toContain('manage_listings');
  });

  test('getAuthenticatedUser throws when profile missing', async () => {
    await setupAuth({ profile: null, profileError: { message: 'No profile' } });
    await expect(getAuthenticatedUser(mockRequest())).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test('getAuthenticatedUser throws when no role assigned', async () => {
    await setupAuth({ roles: [] });
    await expect(getAuthenticatedUser(mockRequest())).rejects.toBeInstanceOf(UnauthorizedError);
  });

  test('getCurrentUser returns null instead of throwing', async () => {
    await setupAuth({ user: null });
    expect(await getCurrentUser()).toBeNull();
  });

  test('getCurrentUser returns the resolved user', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const user = await getCurrentUser();
    expect(user?.id).toBe('user-1');
  });
});

describe('authorization helpers', () => {
  const admin = makeUser({ role: 'agency_admin' });
  const agent = makeUser({ role: 'agent', permissions: ['manage_listings', 'edit_own_listings'] });
  const superAdmin = makeUser({ role: 'super_admin' });

  test('getAuthContext derives isSuperAdmin', () => {
    expect(getAuthContext(superAdmin).isSuperAdmin).toBe(true);
    expect(getAuthContext(admin).isSuperAdmin).toBe(false);
  });

  test('requireRole returns user for allowed role', async () => {
    await setupAuth({ user: { id: 'user-1' }, roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }] });
    const user = await requireRole(mockRequest(), ['agency_admin', 'super_admin']);
    expect(user.role).toBe('agency_admin');
  });

  test('requireRole throws ForbiddenError for disallowed role', async () => {
    await setupAuth({ user: { id: 'user-1' }, roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agent' } }] });
    await expect(requireRole(mockRequest(), ['super_admin'])).rejects.toBeInstanceOf(ForbiddenError);
  });

  test('requirePermission allows super admin', async () => {
    await setupAuth({ user: { id: 'user-1' }, roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'super_admin' } }] });
    const user = await requirePermission(mockRequest(), 'anything');
    expect(user.role).toBe('super_admin');
  });

  test('requirePermission throws for missing permission', async () => {
    await setupAuth({ user: { id: 'user-1' }, roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agent' } }], permissions: [] });
    await expect(requirePermission(mockRequest(), 'manage_billing')).rejects.toBeInstanceOf(ForbiddenError);
  });

  test('requirePermission returns user with matching permission', async () => {
    await setupAuth({
      user: { id: 'user-1' },
      roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agent' } }],
      permissions: [{ permissions: { name: 'manage_listings' } }],
    });
    const user = await requirePermission(mockRequest(), 'manage_listings');
    expect(user.permissions).toContain('manage_listings');
  });

  test('hasRole / hasPermission', () => {
    expect(hasRole(admin, ['agency_admin'])).toBe(true);
    expect(hasRole(agent, ['super_admin'])).toBe(false);
    expect(hasPermission(superAdmin, 'x')).toBe(true);
    expect(hasPermission(agent, 'manage_listings')).toBe(true);
    expect(hasPermission(agent, 'manage_billing')).toBe(false);
  });

  test('capability helpers respect roles and permissions', () => {
    expect(canManageListings(admin)).toBe(true);
    expect(canManageListings(agent)).toBe(true);
    expect(canEditListing(superAdmin, 'other')).toBe(true);
    expect(canEditListing(agent, agent.id)).toBe(true);
    expect(canEditListing(agent, 'someone-else')).toBe(false);
    expect(canDeleteListing(admin)).toBe(true);
    expect(canDeleteListing(agent)).toBe(false);
    expect(canManageInquiries(admin)).toBe(true);
    expect(canUpdateInquiryStatus(agent)).toBe(false);
    expect(canManageUsers(agent)).toBe(false);
    expect(canManageBilling(superAdmin)).toBe(true);
    expect(canViewAnalytics(agent)).toBe(false);
    expect(canManageSettings(admin)).toBe(true);
    expect(canViewAuditLogs(superAdmin)).toBe(true);
    expect(canManageLeads(agent)).toBe(false);
    expect(canViewLeads(agent)).toBe(false);
    expect(canManageReviews(admin)).toBe(true);
    expect(canManageReviews(agent)).toBe(false);
  });
});

describe('tenant isolation', () => {
  const superAdmin = makeUser({ role: 'super_admin' });
  const adminSame = makeUser({ role: 'agency_admin', agency_id: 'agency-1' });
  const adminOther = makeUser({ role: 'agency_admin', agency_id: 'agency-2' });

  test('super admin bypasses tenant checks', () => {
    expect(() => assertSameAgency(superAdmin, 'agency-9')).not.toThrow();
    expect(isSameAgency(superAdmin, 'agency-9')).toBe(true);
  });

  test('assertSameAgency throws when agencies differ', () => {
    expect(() => assertSameAgency(adminOther, 'agency-1')).toThrow(ForbiddenError);
    expect(isSameAgency(adminOther, 'agency-1')).toBe(false);
  });

  test('assertSameAgency throws when resource agency missing', () => {
    expect(() => assertSameAgency(adminSame, null)).toThrow(ForbiddenError);
  });

  test('assertSameAgency passes for same agency', () => {
    expect(() => assertSameAgency(adminSame, 'agency-1')).not.toThrow();
    expect(isSameAgency(adminSame, 'agency-1')).toBe(true);
  });

  test('assertSameAgency throws for undefined resource agency', () => {
    expect(() => assertSameAgency(adminSame, undefined)).toThrow(ForbiddenError);
    expect(isSameAgency(adminSame, undefined)).toBe(false);
  });

  test('assertSameAgency throws for empty string resource agency', () => {
    expect(() => assertSameAgency(adminSame, '')).toThrow(ForbiddenError);
  });

  test('canEditListing allows agent to edit own listing', () => {
    const agentUser = makeUser({ role: 'agent', id: 'agent-1', permissions: ['edit_own_listings'] });
    expect(canEditListing(agentUser, 'agent-1')).toBe(true);
  });

  test('canEditListing denies agent editing others listings', () => {
    const agentUser = makeUser({ role: 'agent', id: 'agent-1', permissions: ['edit_own_listings'] });
    expect(canEditListing(agentUser, 'agent-2')).toBe(false);
  });

  test('canDeleteListing allows agent with delete permission', () => {
    const agentWithDelete = makeUser({ role: 'agent', permissions: ['delete_listings'] });
    expect(canDeleteListing(agentWithDelete)).toBe(true);
  });

  test('canUpdateInquiryStatus allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['update_inquiry_status'] });
    expect(canUpdateInquiryStatus(agentWithPermission)).toBe(true);
  });

  test('canManageUsers allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['manage_users'] });
    expect(canManageUsers(agentWithPermission)).toBe(true);
  });

  test('canViewAnalytics allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['view_analytics'] });
    expect(canViewAnalytics(agentWithPermission)).toBe(true);
  });

  test('canManageSettings allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['manage_settings'] });
    expect(canManageSettings(agentWithPermission)).toBe(true);
  });

  test('canViewAuditLogs allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['view_audit_logs'] });
    expect(canViewAuditLogs(agentWithPermission)).toBe(true);
  });

  test('canManageLeads allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['manage_leads'] });
    expect(canManageLeads(agentWithPermission)).toBe(true);
  });

  test('canViewLeads allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['view_leads'] });
    expect(canViewLeads(agentWithPermission)).toBe(true);
  });

  test('canManageReviews allows agent with permission', () => {
    const agentWithPermission = makeUser({ role: 'agent', permissions: ['manage_reviews'] });
    expect(canManageReviews(agentWithPermission)).toBe(true);
  });
});

describe('role resolution edge cases', () => {
  test('handles array role format', async () => {
    await setupAuth({
      user: { id: 'user-1' },
      roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: [{ name: 'agent' }] }],
    });
    const user = await getAuthenticatedUser(mockRequest());
    expect(user.role).toBe('agent');
  });

  test('handles null roles gracefully', async () => {
    await setupAuth({
      user: { id: 'user-1' },
      roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: null }],
    });
    const user = await getAuthenticatedUser(mockRequest());
    expect(user.role).toBe('viewer');
  });

  test('handles permissions with array name format', async () => {
    await setupAuth({
      user: { id: 'user-1' },
      roles: [{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agent' } }],
      permissions: [{ permissions: { name: ['perm1', 'perm2'] } }],
    });
    const user = await getAuthenticatedUser(mockRequest());
    expect(user.permissions).toContain('perm1');
  });

  test('selects primary role matching agency', async () => {
    await setupAuth({
      user: { id: 'user-1' },
      profile: { id: 'user-1', agency_id: 'agency-2' },
      roles: [
        { role_id: 'r1', agency_id: 'agency-1', roles: { name: 'viewer' } },
        { role_id: 'r2', agency_id: 'agency-2', roles: { name: 'agency_admin' } },
      ],
    });
    const user = await getAuthenticatedUser(mockRequest());
    expect(user.role).toBe('agency_admin');
  });
});
