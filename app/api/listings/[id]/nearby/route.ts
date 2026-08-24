import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';

const PlaceQuerySchema = z.object({
  lat: z.string().regex(/^-?\d+(\.\d+)?$/).optional(),
  lng: z.string().regex(/^-?\d+(\.\d+)?$/).optional(),
  location: z.string().trim().min(2).max(200).optional(),
  radius: z.string().transform(Number).pipe(z.number().min(0.1).max(50)).optional().default('5'),
  categories: z.string().optional().default('school,hospital,restaurant,transport,shopping,cafe'),
});

type NearbyPlace = {
  id: string;
  name: string;
  type: keyof typeof PLACE_CATEGORIES;
  distance: number;
  rating?: number;
  address?: string;
};

const PLACE_CATEGORIES = {
  school: { key: 'amenity', value: 'school' },
  hospital: { key: 'amenity', value: 'hospital' },
  shopping: { key: 'shop', value: 'mall' },
  restaurant: { key: 'amenity', value: 'restaurant' },
  transport: { key: 'public_transport', value: 'station' },
  cafe: { key: 'amenity', value: 'cafe' },
} as const;

async function geocodeLocation(location: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const encoded = encodeURIComponent(location);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encoded}&limit=1`,
      {
        headers: {
          'User-Agent': 'RealEstate-SaaS/1.0',
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) return null;
    const data = await response.json();
    if (data?.[0]) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
    return null;
  } catch (error) {
    logger.error('Geocoding failed', { error: (error as Error).message });
    return null;
  }
}

async function fetchNearbyPlaces(
  lat: number,
  lng: number,
  radius: number,
  categories: string
): Promise<NearbyPlace[]> {
  const catList = categories.split(',') as Array<keyof typeof PLACE_CATEGORIES>;
  const places: NearbyPlace[] = [];
  let placeId = 1;

  const HEADERS: Record<string, string> = {
    'User-Agent': 'RealEstate-SaaS/1.0',
    'Accept': 'application/json',
  };

  const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

  for (const cat of catList) {
    const config = PLACE_CATEGORIES[cat];
    if (!config) continue;

    try {
      const response = await fetch(OVERPASS_URL, {
        method: 'POST',
        body: `data=[out:json][timeout:5];node[${config.key}=${config.value}](around:${radius * 1000},${lat},${lng});out center 10;`,
        headers: { ...HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      if (!response.ok) continue;
      const data = await response.json();

      for (const node of data?.elements || []) {
        const distance = calculateDistance(
          lat, lng,
          node.lat || node.center?.lat,
          node.lon || node.center?.lon
        );
        places.push({
          id: `${cat}-${placeId++}`,
          name: node.tags?.name || `${cat.charAt(0).toUpperCase() + cat.slice(1)}`,
          type: cat,
          distance: Number(distance.toFixed(1)),
          address: node.tags?.['addr:street'],
        });
      }
    } catch (error) {
      logger.error(`Failed to fetch ${cat} places`, { error: (error as Error).message });
    }
  }

  return places.sort((a, b) => a.distance - b.distance);
}

function calculateDistance(lat1: number, lon1: number, lat2: number | undefined, lon2: number | undefined): number {
  if (!lat2 || !lon2) return 0;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await context.params;
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
    const rateLimit = await checkRateLimit(ip, RATE_LIMITS.NEARBY);
    if (!rateLimit.available) {
      return NextResponse.json({ error: 'Nearby-place rate limiting is unavailable', places: [] }, { status: 503 });
    }
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: 'Too many nearby-place requests. Please try again later.', places: [] }, { status: 429 });
    }
    const searchParams = request.nextUrl.searchParams;
    const query = PlaceQuerySchema.parse(Object.fromEntries(searchParams));

    let lat: number | undefined;
    let lng: number | undefined;

    if (query.lat && query.lng) {
      lat = parseFloat(query.lat);
      lng = parseFloat(query.lng);
    } else if (query.location) {
      const coords = await geocodeLocation(query.location);
      if (!coords) {
        return NextResponse.json(
          { error: 'Location not found', places: [] },
          { status: 404 }
        );
      }
      lat = coords.lat;
      lng = coords.lng;
    } else {
      return NextResponse.json(
        { error: 'Either lat/lng or location is required' },
        { status: 400 }
      );
    }

    const places = await fetchNearbyPlaces(lat, lng, query.radius, query.categories);

    return NextResponse.json({
      places,
      source: places.length > 0 ? 'api' : 'unavailable',
      coordinates: { lat, lng },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid parameters', details: error.errors },
        { status: 400 }
      );
    }
    logger.error('Failed to fetch nearby places', { error: (error as Error).message });
    return NextResponse.json(
      { error: 'Internal server error', places: [] },
      { status: 500 }
    );
  }
}
