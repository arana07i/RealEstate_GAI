import { describe, expect, test, vi, afterEach } from 'vitest';
import { checkRateLimit, getRateLimitKey, RATE_LIMITS } from './rate-limit';

describe('getRateLimitKey', () => {
  test('builds a namespaced key', () => {
    expect(getRateLimitKey('1.2.3.4', 'inquiries')).toBe('realestate:ratelimit:inquiries:1.2.3.4');
  });
});

describe('checkRateLimit (in-memory, no Redis configured)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('allows up to MAX_REQUESTS then blocks', async () => {
    // Use a unique endpoint so module-level state does not collide with other tests.
    const endpoint = `test-${Math.random().toString(36).slice(2)}`;
    const ip = '203.0.113.9';

    let first: Awaited<ReturnType<typeof checkRateLimit>> | null = null;
    for (let i = 0; i < 10; i++) {
      const res = await checkRateLimit(ip, endpoint);
      if (i === 0) first = res;
      expect(res.allowed).toBe(true);
    }
    const eleventh = await checkRateLimit(ip, endpoint);
    expect(eleventh.allowed).toBe(false);
    expect(eleventh.remaining).toBe(0);
    expect(first!.available).toBe(true);
  });

  test('tracks distinct keys independently', async () => {
    const endpoint = `test-${Math.random().toString(36).slice(2)}`;
    const a = await checkRateLimit('198.51.100.1', endpoint);
    const b = await checkRateLimit('198.51.100.2', endpoint);
    expect(a.allowed).toBe(true);
    expect(b.allowed).toBe(true);
    // different IPs share the bucket only via endpoint+ip, so both at count 1
    expect(a.remaining).toBe(b.remaining);
  });
});

describe('RATE_LIMITS constants', () => {
  test('exposes expected endpoint names', () => {
    expect(RATE_LIMITS.INQUIRIES).toBe('inquiries');
    expect(RATE_LIMITS.ADMIN_API).toBe('admin-api');
    expect(RATE_LIMITS.MAPS).toBe('maps');
    expect(RATE_LIMITS.NEARBY).toBe('nearby');
  });
});

describe('rate limit edge cases', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('remaining count decreases with each request', async () => {
    const endpoint = `test-${Math.random().toString(36).slice(2)}`;
    const ip = '203.0.113.50';

    const first = await checkRateLimit(ip, endpoint);
    const second = await checkRateLimit(ip, endpoint);
    const third = await checkRateLimit(ip, endpoint);

    expect(first.remaining).toBeGreaterThan(second.remaining);
    expect(second.remaining).toBeGreaterThan(third.remaining);
  });

  test('reset time is in the future', async () => {
    const endpoint = `test-${Math.random().toString(36).slice(2)}`;
    const ip = '203.0.113.51';

    const result = await checkRateLimit(ip, endpoint);
    expect(result.resetTime).toBeGreaterThan(Date.now());
  });

  test('blocked request has zero remaining', async () => {
    const endpoint = `test-${Math.random().toString(36).slice(2)}`;
    const ip = '203.0.113.52';

    for (let i = 0; i < 15; i++) {
      await checkRateLimit(ip, endpoint);
    }

    const blocked = await checkRateLimit(ip, endpoint);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  test('different endpoints track independently', async () => {
    const ip = '203.0.113.53';

    const result1 = await checkRateLimit(ip, 'endpoint-a');
    const result2 = await checkRateLimit(ip, 'endpoint-b');

    expect(result1.allowed).toBe(true);
    expect(result2.allowed).toBe(true);
    expect(result1.remaining).toBe(result2.remaining);
  });
});

describe('production behavior without Redis', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.REDIS_URL;
  });

  test('returns unavailable in production without Redis', async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    Object.assign(process.env, { NODE_ENV: 'production' });

    const result = await checkRateLimit('203.0.113.1', 'test-endpoint');

    expect(result.available).toBe(false);
    expect(result.allowed).toBe(false);

    Object.assign(process.env, { NODE_ENV: originalNodeEnv });
  });
});
