import { describe, expect, test } from 'vitest';
import {
  calculateListingQuality,
  prioritizeInquiries,
  findDuplicateGroups,
} from './realestate';
import type { Listing, Inquiry } from './types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? 'l1',
    agency_id: 'agency-1',
    title: overrides.title ?? 'Property',
    description: overrides.description ?? 'A short description.',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? [],
    status: 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-15T00:00:00Z',
    updated_at: overrides.created_at ?? '2024-01-15T00:00:00Z',
    created_by: 'u',
    updated_by: 'u',
    amenities: overrides.amenities ?? [],
    ...overrides,
  };
}

function makeInquiry(overrides: Partial<Inquiry> = {}): Inquiry {
  return {
    id: overrides.id ?? 'i1',
    agency_id: 'agency-1',
    property_id: overrides.property_id ?? null,
    name: overrides.name ?? 'Jane',
    email: overrides.email ?? 'jane@example.com',
    phone: overrides.phone ?? '+12025550100',
    message: overrides.message ?? 'I would like to schedule a viewing this weekend if possible.',
    status: overrides.status ?? 'new',
    created_at: overrides.created_at ?? new Date().toISOString(),
    created_by: 'u',
    ...('property' in overrides ? { property: overrides.property } : {}),
  };
}

describe('calculateListingQuality', () => {
  test('a fully documented listing scores high', () => {
    const listing = makeListing({
      title: 'Modern Loft',
      description: 'A'.repeat(500),
      image_urls: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg', 'f.jpg'],
      price: 450000,
      area_sqft: 1200,
      bedrooms: 3,
      bathrooms: 2,
      location: 'New York',
      amenities: ['pool', 'gym', 'parking'],
      energy_rating: 'A',
      virtual_tour_url: 'https://example.com/tour',
    });
    const { score, breakdown } = calculateListingQuality(listing);
    expect(score).toBeGreaterThan(80);
    expect(breakdown.description).toBe(20);
    expect(breakdown.images).toBe(20);
    expect(breakdown.energyRating).toBe(5);
  });

  test('a sparse listing scores low', () => {
    const listing = makeListing({
      description: 'short',
      image_urls: [],
      price: 0,
      area_sqft: 0,
      bedrooms: 0,
      bathrooms: 0,
      location: '',
      amenities: [],
    });
    const { score } = calculateListingQuality(listing);
    expect(score).toBeLessThan(40);
  });

  test('score never exceeds 100', () => {
    const listing = makeListing({
      description: 'B'.repeat(600),
      image_urls: Array.from({ length: 10 }, (_, i) => `img${i}.jpg`),
      price: 1,
      area_sqft: 1,
      bedrooms: 5,
      bathrooms: 5,
      location: 'X',
      amenities: ['a', 'b', 'c'],
      energy_rating: 'B',
      virtual_tour_url: 'x',
    });
    expect(calculateListingQuality(listing).score).toBeLessThanOrEqual(100);
  });
});

describe('prioritizeInquiries', () => {
  test('ranks complete, recent, new, property-specific inquiries highest', () => {
    const weak = makeInquiry({ name: '', email: 'bad', phone: '', message: 'hi', status: 'closed' });
    const strong = makeInquiry({
      status: 'new',
      created_at: new Date(Date.now() - 3600_000).toISOString(),
      property_id: 'p1',
      property: { title: 'Loft', location: 'NYC' },
    });
    const ranked = prioritizeInquiries([weak, strong]);
    expect(ranked[0].inquiry.id).toBe(strong.id);
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  test('returns scores in range 0-100', () => {
    const ranked = prioritizeInquiries([makeInquiry(), makeInquiry({ status: 'spam', name: '' })]);
    for (const r of ranked) {
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });
});

describe('findDuplicateGroups', () => {
  test('detects exact duplicates by title, location and price', () => {
    const listings = [
      makeListing({ id: 'a', title: 'Sunny Apartment', location: 'NYC', price: 500000 }),
      makeListing({ id: 'b', title: 'Sunny Apartment', location: 'NYC', price: 500000 }),
      makeListing({ id: 'c', title: 'Different', location: 'LA', price: 900000 }),
    ];
    const groups = findDuplicateGroups(listings);
    expect(groups).toHaveLength(1);
    expect(groups[0].map((g) => g.id).sort()).toEqual(['a', 'b']);
  });

  test('detects fuzzy duplicates by attributes', () => {
    const listings = [
      makeListing({ id: 'a', location: 'NYC', price: 500000, bedrooms: 2, bathrooms: 1, area_sqft: 1000 }),
      makeListing({ id: 'b', location: 'NYC', price: 500000, bedrooms: 2, bathrooms: 1, area_sqft: 1020 }), // rounded area matches
      makeListing({ id: 'c', location: 'NYC', price: 500000, bedrooms: 3, bathrooms: 2, area_sqft: 2000 }), // differs
    ];
    const groups = findDuplicateGroups(listings);
    const found = groups.find((g) => g.map((x) => x.id).sort().join() === 'a,b');
    expect(found).toBeDefined();
  });

  test('returns no groups when all listings are distinct', () => {
    const listings = [
      makeListing({ id: 'a', title: 'A', location: 'NYC', price: 100000 }),
      makeListing({ id: 'b', title: 'B', location: 'LA', price: 200000 }),
    ];
    expect(findDuplicateGroups(listings)).toHaveLength(0);
  });
});
