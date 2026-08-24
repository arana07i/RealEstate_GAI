import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';

vi.mock('@/lib/supabase/server');
vi.mock('@/lib/audit');

import { createClient } from '@/lib/supabase/server';
import { NextRequest } from 'next/server';
import { GET, POST, DELETE } from './route';

function query(data: unknown, error: { message: string } | null = null): SupabaseMockResponse {
  return { data, error, count: Array.isArray(data) ? data.length : null };
}

function mockRequest(body: unknown) {
  return {
    headers: {
      get: (k: string) => (k === 'x-forwarded-for' ? '1.2.3.4' : null),
    },
    json: async () => body,
    nextUrl: { pathname: '/api/admin/property-comparison' },
  } as unknown as NextRequest;
}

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

beforeEach(() => vi.clearAllMocks());

describe('GET /api/admin/property-comparison', () => {
  test('returns 401 when unauthenticated', async () => {
    await setupAuth({ user: null });
    const res = await GET(mockRequest({}));
    expect(res.status).toBe(401);
  });

  test('returns properties for authenticated user', async () => {
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        role_permissions: [query([])],
        property_comparison: [
          {
            data: [
              {
                id: 'pc-1',
                user_id: 'user-1',
                listing_id: 'listing-1',
                created_at: '2024-01-01T00:00:00Z',
                listing: {
                  id: 'listing-1',
                  title: 'Property A',
                  location: 'NYC',
                  price: 500000,
                  image_urls: ['/img.jpg'],
                  status: 'active',
                  bedrooms: 2,
                  bathrooms: 1,
                  area_sqft: 1000,
                },
              },
            ],
            error: null,
          },
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest({}));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.properties).toHaveLength(1);
  });

  test('returns 500 on fetch error', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        property_comparison: [{ data: null, error: { message: 'db error' } }],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await GET(mockRequest({}));
    expect(res.status).toBe(500);
  });
});

describe('POST /api/admin/property-comparison', () => {
  test('returns 401 when unauthenticated', async () => {
    await setupAuth({ user: null });
    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(401);
  });

  test('returns 400 when listing_id is missing', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const res = await POST(mockRequest({}));
    expect(res.status).toBe(400);
  });

  test('returns 404 when listing does not exist', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        listings: [query(null, { message: 'No rows' })],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'missing-listing' }));
    expect(res.status).toBe(404);
  });

  test('returns 404 when listing is inactive or draft', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        listings: [query(null)],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'draft-listing' }));
    expect(res.status).toBe(404);
  });

  test('returns 400 when maximum comparison limit reached', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        listings: [query({ id: 'listing-1', agency_id: 'agency-1' })],
        property_comparison: [{ data: null, error: null, count: 4 }],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(400);
  });

  test('returns 409 when property is already in comparison', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        role_permissions: [query([])],
        listings: [query({ id: 'listing-1', agency_id: 'agency-1' })],
        property_comparison: [
          { data: null, error: null, count: 0 },
          { data: null, error: { code: '23505', message: 'duplicate' } },
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(409);
  });

  test('adds property successfully for valid request', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        listings: [query({ id: 'listing-1', agency_id: 'agency-1' })],
        property_comparison: [
          { data: null, error: null, count: 0 },
          {
            data: {
              id: 'pc-1',
              user_id: 'user-1',
              listing_id: 'listing-1',
              created_at: '2024-01-01T00:00:00Z',
              listing: {
                id: 'listing-1',
                title: 'Property A',
                location: 'NYC',
                price: 500000,
                image_urls: ['/img.jpg'],
                status: 'active',
                bedrooms: 2,
                bathrooms: 1,
                area_sqft: 1000,
              },
            },
            error: null,
          },
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.property.listing_id).toBe('listing-1');
  });

  test('returns 403 when listing belongs to different agency', async () => {
    await setupAuth({ user: { id: 'user-1', email: 'u@example.com' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        listings: [query({ id: 'listing-1', agency_id: 'agency-2' })],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(403);
  });

  test('allows super admin to add any listing', async () => {
    await setupAuth({ user: { id: 'user-1', email: 'u@example.com' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: null })],
        user_roles: [query([{ role_id: 'r1', agency_id: null, roles: { name: 'super_admin' } }])],
        listings: [query({ id: 'listing-1', agency_id: 'agency-2' })],
        property_comparison: [
          { data: null, error: null, count: 0 },
          {
            data: {
              id: 'pc-1',
              user_id: 'user-1',
              listing_id: 'listing-1',
              created_at: '2024-01-01T00:00:00Z',
              listing: {
                id: 'listing-1',
                title: 'Property A',
                location: 'NYC',
                price: 500000,
                image_urls: ['/img.jpg'],
                status: 'active',
                bedrooms: 2,
                bathrooms: 1,
                area_sqft: 1000,
              },
            },
            error: null,
          },
        ],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(201);
  });

  test('returns 500 on database error', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        listings: [query({ id: 'listing-1', agency_id: 'agency-1' })],
        property_comparison: [{ data: null, error: null, count: 0 }, { data: null, error: { message: 'db down' } }],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await POST(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(500);
  });
});

describe('DELETE /api/admin/property-comparison', () => {
  test('returns 401 when unauthenticated', async () => {
    await setupAuth({ user: null });
    const res = await DELETE(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(401);
  });

  test('returns 400 when listing_id is missing', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const res = await DELETE(mockRequest({}));
    expect(res.status).toBe(400);
  });

  test('removes property successfully', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        property_comparison: [{ data: null, error: null }],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await DELETE(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  test('returns 500 on delete error', async () => {
    await setupAuth({ user: { id: 'user-1' } });
    const mock = createSupabaseMock({
      user: { id: 'user-1' },
      responses: {
        profiles: [query({ id: 'user-1', agency_id: 'agency-1' })],
        user_roles: [query([{ role_id: 'r1', agency_id: 'agency-1', roles: { name: 'agency_admin' } }])],
        property_comparison: [{ data: null, error: { message: 'db error' } }],
      },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);

    const res = await DELETE(mockRequest({ listing_id: 'listing-1' }));
    expect(res.status).toBe(500);
  });
});
