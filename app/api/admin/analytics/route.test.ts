import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';

vi.mock('@/lib/auth/authorize', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth/authorize')>();
  return {
    ...actual,
    requirePermission: vi.fn(),
  };
});

vi.mock('@/lib/supabase/server');

import { requirePermission } from '@/lib/auth/authorize';
import { createClient } from '@/lib/supabase/server';
import { NextRequest } from 'next/server';
import { GET } from './route';
import { ForbiddenError, UnauthorizedError } from '@/lib/auth/authorize';

function query(data: unknown, error: { message: string } | null = null, count?: number | null): SupabaseMockResponse {
  return { data, error, count: count ?? (Array.isArray(data) ? data.length : null) };
}

function mockRequest(params: Record<string, string> = {}): NextRequest {
  const url = new URL('http://localhost/api/admin/analytics');
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

  return {
    nextUrl: url,
    headers: {
      get: () => null,
    },
  } as unknown as NextRequest;
}

beforeEach(() => vi.clearAllMocks());

describe('GET /api/admin/analytics', () => {
  test('returns 401 when unauthenticated', async () => {
    vi.mocked(requirePermission).mockRejectedValue(new UnauthorizedError('Unauthorized'));

    const mock = createSupabaseMock({
      user: null,
      authError: { message: 'No user' },
      responses: {
        profiles: [query(null, { message: 'No user' })],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest());
    expect(res.status).toBe(401);
  });

  test('returns 403 when forbidden', async () => {
    vi.mocked(requirePermission).mockRejectedValue(new ForbiddenError('Forbidden'));

    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      authError: null,
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest());
    expect(res.status).toBe(403);
  });

  test('returns analytics with real computed stats on normal data', async () => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    vi.mocked(requirePermission).mockResolvedValue({
      id: 'user-1',
      agency_id: 'agency-1',
      role: 'agency_admin',
      permissions: ['view_analytics'],
    } as never);

    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [
          query({ id: 'user-1', agency_id: 'agency-1' }),
          query([{ full_name: 'Alice' }]),
        ],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        role_permissions: [query([{ permissions: { name: 'view_analytics' } }])],
        listings: [
          query([{ status: 'active', draft: false }]),
          query([{ status: 'active', draft: false }, { status: 'active', draft: false }]),
          query([{ status: 'active', draft: false, location: 'NYC', price: 500000 }]),
          query([{ status: 'active', draft: false, location: 'NYC', price: 500000 }]),
        ],
        inquiries: [
          query([{ status: 'new' }]),
          query([{ status: 'new' }, { status: 'new' }]),
        ],
        leads: [
          query([{ status: 'new' }]),
          query([{ status: 'new' }]),
        ],
        visits: [
          query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }]),
          query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }, { status: 'completed', scheduled_at: '2024-01-02T00:00:00Z' }]),
          ...Array.from({ length: 6 }, () => query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }])),
          query([{ agent_id: 'a1', status: 'completed', agent: [{ full_name: 'Alice' }] }]),
          query([{ scheduled_at: '2024-01-01T00:00:00Z' }]),
        ],
        page_views: [
          query([{ agency_id: 'agency-1', source: 'direct' }]),
          query([{ agency_id: 'agency-1', source: 'direct' }, { agency_id: 'agency-1', source: 'direct' }]),
          query([{ agency_id: 'agency-1', source: 'direct' }]),
        ],
        property_views: [
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest({ startDate: thirtyDaysAgo, endDate: now.toISOString() }));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.stats.totalListings).toBe(1);
    expect(body.stats.totalInquiries).toBe(1);
    expect(body.stats.totalLeads).toBe(1);
    expect(body.stats.totalVisits).toBe(1);
    expect(body.stats.totalVisitors).toBe(1);
    expect(body.stats.totalBookings).toBe(1);
    expect(body.stats.inquiryToVisitConversion).toBeCloseTo(100);
    expect(body.stats.visitConversionRate).toBeCloseTo(100);
    expect(body.conversion.inquiryToVisit).toBeCloseTo(100);
    expect(body.conversion.visitConversion).toBeCloseTo(100);
    expect(body.comparisons).toBeDefined();
  });

  test('returns zeroed stats when no data exists', async () => {
    vi.mocked(requirePermission).mockResolvedValue({
      id: 'user-1',
      agency_id: 'agency-1',
      role: 'agency_admin',
      permissions: ['view_analytics'],
    } as never);

    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' }), query([])],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        role_permissions: [query([{ permissions: { name: 'view_analytics' } }])],
        listings: [query([]), query([]), query([]), query([])],
        inquiries: [query([]), query([])],
        leads: [query([]), query([])],
        visits: Array.from({ length: 10 }, () => query([])),
        page_views: [query([]), query([]), query([])],
        property_views: Array.from({ length: 7 }, () => query([])),
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest());
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.stats.totalListings).toBe(0);
    expect(body.stats.totalInquiries).toBe(0);
    expect(body.stats.totalVisits).toBe(0);
    expect(body.stats.totalVisitors).toBe(0);
    expect(body.stats.inquiryToVisitConversion).toBe(0);
    expect(body.stats.visitConversionRate).toBe(0);
    expect(body.stats.visitorGrowth).toBe(0);
    expect(body.stats.bookingGrowth).toBe(0);
  });

  test('computes time period comparisons when previous period is derivable', async () => {
    const now = new Date();
    const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    vi.mocked(requirePermission).mockResolvedValue({
      id: 'user-1',
      agency_id: 'agency-1',
      role: 'agency_admin',
      permissions: ['view_analytics'],
    } as never);

    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [
          query({ id: 'user-1', agency_id: 'agency-1' }),
          query([{ full_name: 'Alice' }]),
        ],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        role_permissions: [query([{ permissions: { name: 'view_analytics' } }])],
        listings: [
          query([{ status: 'active', draft: false }, { status: 'active', draft: false }]),
          query([{ status: 'active', draft: false }]),
          query([{ status: 'active', draft: false, location: 'NYC', price: 500000 }]),
          query([{ status: 'active', draft: false, location: 'NYC', price: 500000 }]),
        ],
        inquiries: [
          query([{ status: 'new' }, { status: 'new' }]),
          query([{ status: 'new' }]),
        ],
        leads: [
          query([{ status: 'new' }, { status: 'new' }]),
          query([{ status: 'new' }]),
        ],
        visits: [
          query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }, { status: 'completed', scheduled_at: '2024-01-02T00:00:00Z' }]),
          query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }]),
          ...Array.from({ length: 6 }, () => query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }])),
          query([{ agent_id: 'a1', status: 'completed', agent: [{ full_name: 'Alice' }] }]),
          query([{ scheduled_at: '2024-01-01T00:00:00Z' }]),
        ],
        page_views: [
          query([{ agency_id: 'agency-1', source: 'direct' }, { agency_id: 'agency-1', source: 'direct' }]),
          query([{ agency_id: 'agency-1', source: 'direct' }]),
          query([{ agency_id: 'agency-1', source: 'direct' }]),
        ],
        property_views: [
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest({ startDate, endDate: now.toISOString() }));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.comparisons).toBeDefined();
    expect(body.comparisons.listings.change).toBe(100);
    expect(body.comparisons.inquiries.change).toBe(100);
    expect(body.comparisons.visits.change).toBe(100);
    expect(body.comparisons.visitors.change).toBe(100);
  });

  test('returns 500 on unexpected error', async () => {
    vi.mocked(requirePermission).mockRejectedValue(new Error('Unexpected DB failure'));

    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {},
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest());
    expect(res.status).toBe(500);
  });

  test('handles conversion calculation with zero inquiries', async () => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    vi.mocked(requirePermission).mockResolvedValue({
      id: 'user-1',
      agency_id: 'agency-1',
      role: 'agency_admin',
      permissions: ['view_analytics'],
    } as never);

    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [
          query({ id: 'user-1', agency_id: 'agency-1' }),
          query([]),
        ],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        role_permissions: [query([{ permissions: { name: 'view_analytics' } }])],
        listings: [
          query([{ status: 'active', draft: false }]),
          query([]),
          query([{ status: 'active', draft: false, location: 'NYC', price: 500000 }]),
          query([]),
        ],
        inquiries: [query([]), query([])],
        leads: [query([]), query([])],
        visits: [
          query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }]),
          query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }]),
          ...Array.from({ length: 6 }, () => query([{ status: 'completed', scheduled_at: '2024-01-01T00:00:00Z' }])),
          query([{ agent_id: 'a1', status: 'completed', agent: [{ full_name: 'Alice' }] }]),
          query([{ scheduled_at: '2024-01-01T00:00:00Z' }]),
        ],
        page_views: [
          query([{ agency_id: 'agency-1', source: 'direct' }]),
          query([]),
          query([{ agency_id: 'agency-1', source: 'direct' }]),
        ],
        property_views: [
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
          query([{ agency_id: 'agency-1', listing_id: 'l1' }]),
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest({ startDate: thirtyDaysAgo, endDate: now.toISOString() }));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.stats.inquiryToVisitConversion).toBe(0);
    expect(body.stats.visitConversionRate).toBeCloseTo(100);
  });
});
