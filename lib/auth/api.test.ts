import { describe, expect, test, vi, beforeEach } from 'vitest';

vi.mock('@/lib/auth/authorize', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth/authorize')>();
  return {
    ...actual,
    requirePermission: vi.fn(),
  };
});
vi.mock('@/lib/supabase/server');

import { NextRequest, NextResponse } from 'next/server';
import { ForbiddenError, UnauthorizedError, requirePermission } from '@/lib/auth/authorize';
import { requireApiPermission } from './api';

function mockRequest(pathname = '/api/admin/users'): NextRequest {
  return { nextUrl: { pathname } } as unknown as NextRequest;
}

beforeEach(() => vi.clearAllMocks());

describe('requireApiPermission', () => {
  test('returns the user when authorized', async () => {
    const user = { id: 'u1', role: 'super_admin', permissions: [] } as never;
    vi.mocked(requirePermission).mockResolvedValue(user);

    const result = await requireApiPermission(mockRequest(), 'manage_users');

    expect(result).toBe(user);
  });

  test('returns 401 JSON for UnauthorizedError', async () => {
    vi.mocked(requirePermission).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const result = await requireApiPermission(mockRequest(), 'manage_users');

    expect(result).toBeInstanceOf(NextResponse);
    const body = await (result as NextResponse).json();
    expect(body).toEqual({ error: 'Unauthorized' });
    expect((result as NextResponse).status).toBe(401);
  });

  test('returns 403 JSON for ForbiddenError', async () => {
    vi.mocked(requirePermission).mockRejectedValue(new ForbiddenError('Forbidden'));

    const result = await requireApiPermission(mockRequest(), 'manage_users');

    expect((result as NextResponse).status).toBe(403);
    const body = await (result as NextResponse).json();
    expect(body).toEqual({ error: 'Forbidden' });
  });

  test('returns 500 JSON for unexpected errors', async () => {
    vi.mocked(requirePermission).mockRejectedValue(new Error('boom'));

    const result = await requireApiPermission(mockRequest(), 'manage_users');

    expect((result as NextResponse).status).toBe(500);
    const body = await (result as NextResponse).json();
    expect(body).toEqual({ error: 'Internal server error' });
  });
});
