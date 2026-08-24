import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import { GET } from './route';

describe('GET /api/health', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.STRIPE_SECRET_KEY = 'sk_test';
  });

  test('reports healthy when both services are configured', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('healthy');
    expect(body.checks.supabase).toBe('healthy');
    expect(body.checks.stripe).toBe('healthy');
  });

  test('reports degraded when Stripe is not configured', async () => {
    delete process.env.STRIPE_SECRET_KEY;
    const res = await GET();
    const body = await res.json();
    expect(body.checks.stripe).toBe('degraded');
    expect(res.status).toBe(200);
  });

  test('reports unhealthy when Supabase is not configured', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const res = await GET();
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.status).toBe('unhealthy');
  });

  test('handles unexpected errors gracefully', async () => {
    const spy = vi.spyOn(Date.prototype, 'toISOString');
    spy.mockImplementation(() => {
      throw new Error('clock broken');
    });
    const res = await GET();
    expect(res.status).toBe(500);
    spy.mockRestore();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalEnv.NEXT_PUBLIC_SUPABASE_URL;
    process.env.STRIPE_SECRET_KEY = originalEnv.STRIPE_SECRET_KEY;
  });
});
