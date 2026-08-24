import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from '@/lib/test-helpers/mock-supabase';

vi.mock('@/lib/supabase/admin');
vi.mock('@/lib/email');
vi.mock('@/lib/rate-limit');

import { NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendInquiryNotification } from '@/lib/email';
import { checkRateLimit } from '@/lib/rate-limit';
import { POST } from './route';

function makeRequest(body: unknown, ip = '1.2.3.4') {
  return {
    headers: { get: (k: string) => (k === 'x-forwarded-for' ? ip : null) },
    json: async () => body,
  } as unknown as NextRequest;
}

function query(data: unknown, error: { message: string } | null = null): SupabaseMockResponse {
  return { data, error, count: Array.isArray(data) ? data.length : null };
}

const AGENCY_ID = '11111111-1111-4111-8111-111111111111';
const PROPERTY_ID = '22222222-2222-4222-8222-222222222222';

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    agency_id: AGENCY_ID,
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '+12025550100',
    message: 'I would like to schedule a viewing.',
    ...overrides,
  };
}

const ALLOWED = { available: true, allowed: true, remaining: 9, resetTime: Date.now() + 60000 };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(checkRateLimit).mockResolvedValue(ALLOWED as never);
  vi.mocked(sendInquiryNotification).mockResolvedValue(undefined as never);
});

describe('POST /api/inquiries', () => {
  test('creates an inquiry for a valid request', async () => {
    const mock = createSupabaseMock({
      responses: {
        agencies: [query({ id: 'agency-1', subscription_status: 'active' }), query({ email: 'agency@example.com' })],
        inquiries: [query(null)],
      },
    });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(sendInquiryNotification).toHaveBeenCalledOnce();
  });

  test('returns 400 for invalid payload', async () => {
    const mock = createSupabaseMock({ responses: {} });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest({ agency_id: 'agency-1', email: 'not-an-email' }));
    expect(res.status).toBe(400);
  });

  test('returns 429 when rate limited', async () => {
    vi.mocked(checkRateLimit).mockResolvedValue({ available: true, allowed: false, remaining: 0, resetTime: Date.now() + 1000 } as never);
    const mock = createSupabaseMock({ responses: {} });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(429);
  });

  test('returns 503 when admin client is unavailable', async () => {
    vi.mocked(createAdminClient).mockReturnValue(null as never);
    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(503);
  });

  test('returns 400 when the agency does not exist', async () => {
    const mock = createSupabaseMock({ responses: { agencies: [query(null, { message: 'No rows' })] } });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(400);
  });

  test('returns 403 when the agency subscription is canceled', async () => {
    const mock = createSupabaseMock({
      responses: { agencies: [query({ id: 'agency-1', subscription_status: 'canceled' })] },
    });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(403);
  });

  test('returns 404 when the referenced property is missing', async () => {
    const mock = createSupabaseMock({
      responses: {
        agencies: [query({ id: 'agency-1', subscription_status: 'active' })],
        listings: [query(null, { message: 'No rows' })],
      },
    });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest(validBody({ property_id: PROPERTY_ID })));
    expect(res.status).toBe(404);
  });

  test('returns 500 when the insert fails', async () => {
    const mock = createSupabaseMock({
      responses: {
        agencies: [query({ id: 'agency-1', subscription_status: 'active' }), query({ email: 'agency@example.com' })],
        inquiries: [query(null, { message: 'db error' })],
      },
    });
    vi.mocked(createAdminClient).mockReturnValue(mock as never);

    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(500);
  });
});
