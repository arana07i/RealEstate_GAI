import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { geocodeAddress } from '@/lib/maps';
import { logger } from '@/lib/logger';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';

const GeocodeQuerySchema = z.object({
  address: z.string().trim().min(2).max(200),
});

export async function GET(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const rateLimit = await checkRateLimit(ip, RATE_LIMITS.MAPS);
  if (!rateLimit.available) {
    return NextResponse.json({ error: 'Map service rate limiting is unavailable' }, { status: 503 });
  }
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Too many map requests. Please try again later.' }, { status: 429 });
  }
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = GeocodeQuerySchema.parse(Object.fromEntries(searchParams));

    const result = await geocodeAddress(query.address);

    if (!result) {
      return NextResponse.json({ error: 'Location not found' }, { status: 404 });
    }

    return NextResponse.json({ coordinates: result.coordinates, formatted_address: result.formatted_address });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid parameters', details: error.errors }, { status: 400 });
    }
    logger.error('Failed to geocode address', { error: (error as Error).message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
