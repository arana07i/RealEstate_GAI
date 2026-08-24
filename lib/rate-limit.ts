interface RateLimitEntry {
  count: number;
  resetTime: number;
}

export interface RateLimitResult {
  allowed: boolean;
  available: boolean;
  remaining: number;
  resetTime: number;
}

const rateLimits = new Map<string, RateLimitEntry>();
const WINDOW_MS = 60000;
const MAX_REQUESTS = 10;
const MAX_ENTRIES = 10000;

export function getRateLimitKey(ip: string, endpoint: string): string {
  return `realestate:ratelimit:${endpoint}:${ip}`;
}

function checkRateLimitMemory(ip: string, endpoint: string): RateLimitResult {
  const key = getRateLimitKey(ip, endpoint);
  const now = Date.now();

  for (const [k, e] of rateLimits) {
    if (now > e.resetTime) rateLimits.delete(k);
  }

  const entry = rateLimits.get(key);
  if (!entry || now > entry.resetTime) {
    const resetTime = now + WINDOW_MS;
    if (rateLimits.size >= MAX_ENTRIES) {
      const oldestKey = rateLimits.keys().next().value;
      if (oldestKey) rateLimits.delete(oldestKey);
    }
    rateLimits.set(key, { count: 1, resetTime });
    return { available: true, allowed: true, remaining: MAX_REQUESTS - 1, resetTime };
  }

  if (entry.count >= MAX_REQUESTS) {
    return { available: true, allowed: false, remaining: 0, resetTime: entry.resetTime };
  }

  entry.count++;
  return { available: true, allowed: true, remaining: MAX_REQUESTS - entry.count, resetTime: entry.resetTime };
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.REDIS_TOKEN;
  if (!url || !token || !url.startsWith('https://')) return null;
  return { url: url.replace(/\/$/, ''), token };
}

async function checkRateLimitRedis(ip: string, endpoint: string): Promise<RateLimitResult | null> {
  const config = getRedisConfig();
  if (!config) return null;

  const script = [
    'local current = redis.call("INCR", KEYS[1])',
    'if current == 1 then redis.call("PEXPIRE", KEYS[1], ARGV[1]) end',
    'return {current, redis.call("PTTL", KEYS[1])}',
  ].join('\n');

  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['EVAL', script, '1', getRateLimitKey(ip, endpoint), String(WINDOW_MS)]]),
      cache: 'no-store',
    });
    if (!response.ok) return null;

    const payload = await response.json() as Array<{ result?: [number, number]; error?: string }>;
    const result = payload[0]?.result;
    if (!result || payload[0]?.error) return null;

    const count = Number(result[0]);
    const ttl = Math.max(0, Number(result[1]));
    return {
      available: true,
      allowed: count <= MAX_REQUESTS,
      remaining: Math.max(0, MAX_REQUESTS - count),
      resetTime: Date.now() + ttl,
    };
  } catch {
    return null;
  }
}

export async function checkRateLimit(ip: string, endpoint: string): Promise<RateLimitResult> {
  const redisResult = await checkRateLimitRedis(ip, endpoint);
  if (redisResult) return redisResult;

  if (process.env.NODE_ENV === 'production') {
    return { available: false, allowed: false, remaining: 0, resetTime: 0 };
  }

  return checkRateLimitMemory(ip, endpoint);
}

export const RATE_LIMITS = {
  INQUIRIES: 'inquiries',
  ADMIN_API: 'admin-api',
  MAPS: 'maps',
  NEARBY: 'nearby',
};
