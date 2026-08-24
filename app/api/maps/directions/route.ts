import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getDirections, type Coordinates } from '@/lib/maps';
import { logger } from '@/lib/logger';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';

const DirectionsQuerySchema = z.object({
  origin: z.string().regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/),
  destination: z.string().regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/),
  mode: z.enum(['driving', 'walking', 'bicycling', 'transit']).optional().default('driving'),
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
    const query = DirectionsQuerySchema.parse(Object.fromEntries(searchParams));

    const parseCoords = (str: string): Coordinates => {
      const [lat, lng] = str.split(',').map(Number);
      return { lat, lng };
    };

    const origin = parseCoords(query.origin);
    const destination = parseCoords(query.destination);

    const directions = await getDirections(origin, destination, query.mode);

    if (!directions) {
      return NextResponse.json({ error: 'No route found' }, { status: 404 });
    }

    return NextResponse.json({ directions });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid parameters', details: error.errors }, { status: 400 });
    }
    logger.error('Failed to fetch directions', { error: (error as Error).message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
