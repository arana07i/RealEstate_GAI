import { describe, expect, test } from 'vitest';
import {
  derivePreferenceProfile,
  scoreListing,
  rankListings,
  scoreFactors,
  explainListing,
  RECOMMENDATION_WEIGHTS,
  MAX_RECOMMENDATION_SCORE,
  type PreferenceProfile,
} from './recommendations';
import type { Listing } from './types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? Math.random().toString(36).slice(2),
    agency_id: 'agency-1',
    title: overrides.title ?? 'Test Property',
    description: overrides.description ?? 'A lovely property with many rooms.',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? ['https://example.com/a.jpg'],
    status: 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    created_by: 'user-1',
    updated_by: 'user-1',
    amenities: overrides.amenities ?? [],
  };
}

describe('derivePreferenceProfile', () => {
  test('derives budget range from interacted listings', () => {
    const profile = derivePreferenceProfile({
      savedListings: [
        makeListing({ price: 400000 }),
        makeListing({ price: 600000 }),
      ],
    });
    expect(profile.budgetMin).toBeLessThan(500000);
    expect(profile.budgetMax).toBeGreaterThan(500000);
    expect(profile.signalCount).toBe(2);
  });

  test('prefers explicit saved-search price bounds', () => {
    const profile = derivePreferenceProfile({
      savedSearches: [{ filters: { minPrice: 100000, maxPrice: 200000 } } as never],
    });
    expect(profile.budgetMin).toBe(100000);
    expect(profile.budgetMax).toBe(200000);
  });

  test('collects preferred locations from interacted listings', () => {
    const profile = derivePreferenceProfile({
      viewedListings: [makeListing({ location: 'Downtown Seattle' })],
    });
    expect(profile.preferredLocations).toContain('downtown seattle');
  });

  test('derives minimum bedrooms from the strongest requirement', () => {
    const profile = derivePreferenceProfile({
      savedListings: [makeListing({ bedrooms: 2 }), makeListing({ bedrooms: 4 })],
    });
    expect(profile.minBedrooms).toBe(4);
  });

  test('emerging amenities appear only when frequent enough', () => {
    const profile = derivePreferenceProfile({
      savedListings: [
        makeListing({ amenities: ['pool', 'gym'] }),
        makeListing({ amenities: ['pool', 'parking'] }),
        makeListing({ amenities: ['gym', 'parking'] }),
      ],
    });
    // "pool" appears in 2/3 -> below ceil(3/2)=2? 2 >= 2 so it qualifies.
    expect(profile.preferredAmenities).toContain('pool');
    // "gym" appears in 2/3 -> qualifies
    expect(profile.preferredAmenities).toContain('gym');
  });

  test('empty signals produce a neutral profile', () => {
    const profile = derivePreferenceProfile({});
    expect(profile.budgetMin).toBeNull();
    expect(profile.signalCount).toBe(0);
  });
});

describe('scoreListing', () => {
  const profile: PreferenceProfile = {
    budgetMin: 400000,
    budgetMax: 600000,
    preferredLocations: ['new york'],
    minBedrooms: 3,
    minBathrooms: 2,
    preferredAmenities: ['pool'],
    signalCount: 5,
  };

  test('gives full budget points for in-range price', () => {
    const { score, reasons } = scoreListing(profile, makeListing({ price: 500000 }));
    expect(score).toBeGreaterThanOrEqual(RECOMMENDATION_WEIGHTS.budget);
    expect(reasons.some((r) => r.includes('budget'))).toBe(true);
  });

  test('rewards location match', () => {
    const { score } = scoreListing(profile, makeListing({ location: 'New York' }));
    const { score: noMatch } = scoreListing(profile, makeListing({ location: 'Los Angeles' }));
    expect(score - noMatch).toBe(RECOMMENDATION_WEIGHTS.location);
  });

  test('rewards meeting bedroom and bathroom minimums', () => {
    const strong = scoreListing(profile, makeListing({ bedrooms: 3, bathrooms: 2 }));
    const weak = scoreListing(profile, makeListing({ bedrooms: 1, bathrooms: 1 }));
    expect(strong.score).toBeGreaterThan(weak.score);
  });

  test('rewards preferred amenities', () => {
    const withAmenity = scoreListing(profile, makeListing({ amenities: ['pool'] }));
    const without = scoreListing(profile, makeListing({ amenities: ['gym'] }));
    expect(withAmenity.score).toBeGreaterThan(without.score);
  });

  test('never exceeds the maximum score', () => {
    const perfect = scoreListing(profile, makeListing({
      price: 500000,
      location: 'New York',
      bedrooms: 3,
      bathrooms: 2,
      amenities: ['pool'],
      featured: true,
    }));
    expect(perfect.score).toBeLessThanOrEqual(MAX_RECOMMENDATION_SCORE);
  });
});

describe('rankListings', () => {
  const profile: PreferenceProfile = {
    budgetMin: 400000,
    budgetMax: 600000,
    preferredLocations: ['new york'],
    minBedrooms: 2,
    minBathrooms: 1,
    preferredAmenities: [],
    signalCount: 3,
  };

  test('sorts by descending score', () => {
    const listings = [
      makeListing({ id: 'a', price: 1000000, location: 'Nowhere' }),
      makeListing({ id: 'b', price: 500000, location: 'New York' }),
    ];
    const ranked = rankListings(profile, listings);
    expect(ranked[0].listing_id).toBe('b');
    expect(ranked[0].match_score).toBeGreaterThanOrEqual(ranked[1].match_score);
  });

  test('excludes already-interacted listings', () => {
    const listings = [
      makeListing({ id: 'seen', price: 500000, location: 'New York' }),
      makeListing({ id: 'fresh', price: 500000, location: 'New York' }),
    ];
    const ranked = rankListings(profile, listings, ['seen']);
    expect(ranked.find((r) => r.listing_id === 'seen')).toBeUndefined();
    expect(ranked.find((r) => r.listing_id === 'fresh')).toBeDefined();
  });

  test('returns AiRecommendation shape', () => {
    const ranked = rankListings(profile, [makeListing({ id: 'x' })]);
    expect(ranked[0]).toHaveProperty('match_score');
    expect(ranked[0]).toHaveProperty('reasons');
    expect(ranked[0]).toHaveProperty('listing');
  });
});

const emptyProfile: PreferenceProfile = {
  budgetMin: null,
  budgetMax: null,
  preferredLocations: [],
  minBedrooms: null,
  minBathrooms: null,
  preferredAmenities: [],
  signalCount: 0,
};

describe('scoreFactors', () => {
  const profile: PreferenceProfile = {
    budgetMin: 400000,
    budgetMax: 600000,
    preferredLocations: ['new york'],
    minBedrooms: 3,
    minBathrooms: 2,
    preferredAmenities: ['pool', 'gym'],
    signalCount: 5,
  };

  test('exposes one factor per scoring dimension', () => {
    const factors = scoreFactors(profile, makeListing({ id: 'p' }));
    expect(factors.map((f) => f.name)).toEqual(['budget', 'location', 'bedrooms', 'bathrooms', 'amenities', 'quality']);
    expect(factors.every((f) => f.contributesToScore)).toBe(true);
  });

  test('awards full points for a perfect match', () => {
    const listing = makeListing({
      id: 'perfect',
      price: 500000,
      location: 'New York',
      bedrooms: 3,
      bathrooms: 2,
      amenities: ['pool', 'gym'],
      featured: true,
      image_urls: ['a.jpg', 'b.jpg'],
      description: 'A wonderful spacious home with lovely features throughout the neighborhood.'.repeat(2),
    });
    const factors = scoreFactors(profile, listing);
    expect(factors.find((f) => f.name === 'budget')?.points).toBe(RECOMMENDATION_WEIGHTS.budget);
    expect(factors.find((f) => f.name === 'location')?.points).toBe(RECOMMENDATION_WEIGHTS.location);
    expect(factors.find((f) => f.name === 'bedrooms')?.points).toBe(RECOMMENDATION_WEIGHTS.bedrooms);
    expect(factors.find((f) => f.name === 'bathrooms')?.points).toBe(RECOMMENDATION_WEIGHTS.bathrooms);
    expect(factors.find((f) => f.name === 'amenities')?.points).toBe(RECOMMENDATION_WEIGHTS.amenities);
    expect(factors.find((f) => f.name === 'quality')?.points).toBe(RECOMMENDATION_WEIGHTS.quality);
  });

  test('budget boundary: exact bounds count as in range', () => {
    expect(scoreFactors(profile, makeListing({ id: 'lo', price: 400000 })).find((f) => f.name === 'budget')?.points).toBe(
      RECOMMENDATION_WEIGHTS.budget,
    );
    expect(scoreFactors(profile, makeListing({ id: 'hi', price: 600000 })).find((f) => f.name === 'budget')?.points).toBe(
      RECOMMENDATION_WEIGHTS.budget,
    );
    expect(
      scoreFactors(profile, makeListing({ id: 'lo', price: 400000 })).find((f) => f.name === 'budget')?.reason,
    ).toMatch(/budget/);
  });

  test('budget above range yields partial points and a negative reason', () => {
    const f = scoreFactors(profile, makeListing({ id: 'above', price: 900000 })).find((f) => f.name === 'budget')!;
    expect(f.points).toBe(20);
    expect(f.negativeReason).toMatch(/above your budget/);
  });

  test('budget below range yields partial points and a negative reason', () => {
    const f = scoreFactors(profile, makeListing({ id: 'below', price: 200000 })).find((f) => f.name === 'budget')!;
    expect(f.points).toBe(15);
    expect(f.negativeReason).toMatch(/below your minimum/);
  });

  test('budget with non-positive price yields zero points and no reason', () => {
    const f = scoreFactors(profile, makeListing({ id: 'p0', price: 0 })).find((f) => f.name === 'budget')!;
    expect(f.points).toBe(0);
    expect(f.reason).toBeUndefined();
    expect(f.negativeReason).toBeUndefined();
  });

  test('location boundary: substring match', () => {
    const match = scoreFactors(profile, makeListing({ id: 'm', location: 'New York City' })).find(
      (f) => f.name === 'location',
    )!;
    expect(match.points).toBe(RECOMMENDATION_WEIGHTS.location);
    expect(match.reason).toBe('Located in New York City');

    const miss = scoreFactors(profile, makeListing({ id: 'x', location: 'Los Angeles' })).find(
      (f) => f.name === 'location',
    )!;
    expect(miss.points).toBe(0);
    expect(miss.negativeReason).toMatch(/doesn't match/);
  });

  test('location with no preference yields neutral points and no negative reason', () => {
    const f = scoreFactors(emptyProfile, makeListing({ id: 'n', location: 'Anywhere' })).find((f) => f.name === 'location')!;
    expect(f.points).toBe(Math.round(RECOMMENDATION_WEIGHTS.location / 2));
    expect(f.reason).toBeUndefined();
    expect(f.negativeReason).toBeUndefined();
  });

  test('bedroom boundary: exact minimum meets requirement', () => {
    const f = scoreFactors(profile, makeListing({ id: 'b3', bedrooms: 3 })).find((f) => f.name === 'bedrooms')!;
    expect(f.points).toBe(RECOMMENDATION_WEIGHTS.bedrooms);
    expect(f.reason).toMatch(/\+ bedrooms/);
  });

  test('bedroom above minimum still qualifies for full points', () => {
    const f = scoreFactors(profile, makeListing({ id: 'b4', bedrooms: 4 })).find((f) => f.name === 'bedrooms')!;
    expect(f.points).toBe(RECOMMENDATION_WEIGHTS.bedrooms);
    expect(f.reason).toMatch(/4\+ bedrooms/);
  });

  test('bedrooms below minimum yield partial points and a negative reason', () => {
    const f = scoreFactors(profile, makeListing({ id: 'b2', bedrooms: 2 })).find((f) => f.name === 'bedrooms')!;
    expect(f.points).toBe(10); // round(15 * 2/3)
    expect(f.negativeReason).toMatch(/below your minimum/);
  });

  test('missing bedrooms on listing yields reduced points', () => {
    const listing = { ...makeListing({ id: 'bn', bedrooms: 0 }), bedrooms: null };
    const f = scoreFactors(profile, listing).find((f) => f.name === 'bedrooms')!;
    expect(f.points).toBe(Math.round(RECOMMENDATION_WEIGHTS.bedrooms / 3));
  });

  test('missing bedrooms on profile yields neutral points', () => {
    const noBedProfile = { ...profile, minBedrooms: null };
    const f = scoreFactors(noBedProfile, makeListing({ id: 'x', bedrooms: 3 })).find((f) => f.name === 'bedrooms')!;
    expect(f.points).toBe(Math.round(RECOMMENDATION_WEIGHTS.bedrooms / 2));
    expect(f.reason).toBeUndefined();
    expect(f.negativeReason).toBeUndefined();
  });

  test('bathrooms below minimum yield a negative reason', () => {
    const f = scoreFactors(profile, makeListing({ id: 'ba1', bathrooms: 1 })).find((f) => f.name === 'bathrooms')!;
    expect(f.points).toBe(5); // round(10 * 1/2)
    expect(f.negativeReason).toMatch(/below your minimum/);
  });

  test('missing bathrooms on listing yields reduced points', () => {
    const listing = { ...makeListing({ id: 'bn' }), bathrooms: null };
    const f = scoreFactors(profile, listing).find((f) => f.name === 'bathrooms')!;
    expect(f.points).toBe(Math.round(RECOMMENDATION_WEIGHTS.bathrooms / 3));
  });

  test('amenities partial match scales with overlap', () => {
    const f = scoreFactors(profile, makeListing({ id: 'a', amenities: ['pool'] })).find((f) => f.name === 'amenities')!;
    expect(f.points).toBe(5); // round(10 * 1/2)
    expect(f.reason).toMatch(/pool/);
  });

  test('amenities complete miss yields zero points and a negative reason', () => {
    const f = scoreFactors(profile, makeListing({ id: 'a', amenities: ['garage'] })).find((f) => f.name === 'amenities')!;
    expect(f.points).toBe(0);
    expect(f.negativeReason).toMatch(/Missing your preferred amenities/);
  });

  test('quality only scores featured flag, photos and long description', () => {
    const minimal = {
      ...makeListing({ featured: false, image_urls: [], description: 'short' }),
      image_urls: [],
      description: 'short',
    };
    const q = scoreFactors(profile, minimal).find((f) => f.name === 'quality')!;
    expect(q.points).toBe(0);
    expect(q.details).toHaveLength(0);
    expect(q.reason).toBeUndefined();
  });

  test('quality details surface photos and description', () => {
    const listing = makeListing({
      id: 'q',
      featured: false,
      image_urls: ['a.jpg', 'b.jpg'],
      description: 'A'.repeat(130),
    });
    const q = scoreFactors(profile, listing).find((f) => f.name === 'quality')!;
    expect(q.points).toBe(6); // photos 3 + description 3
    expect(q.details).toEqual(['Multiple photos', 'Detailed description']);
  });
});

describe('explainListing', () => {
  const profile: PreferenceProfile = {
    budgetMin: 400000,
    budgetMax: 600000,
    preferredLocations: ['new york'],
    minBedrooms: 3,
    minBathrooms: 2,
    preferredAmenities: ['pool'],
    signalCount: 5,
  };

  test('matchScore is always consistent with scoreListing', () => {
    const listing = makeListing({
      id: 'c',
      price: 900000,
      location: 'Los Angeles',
      bedrooms: 2,
      bathrooms: 1,
      amenities: [],
    });
    const explanation = explainListing(profile, listing);
    expect(explanation.matchScore).toBe(scoreListing(profile, listing).score);
  });

  test('sum of contributing factors equals the matchScore', () => {
    const listing = makeListing({
      id: 'c',
      price: 500000,
      location: 'New York',
      bedrooms: 3,
      bathrooms: 2,
      amenities: ['pool'],
      featured: true,
      image_urls: ['a.jpg', 'b.jpg'],
      description: 'A wonderful spacious home with lovely features throughout the neighborhood.',
    });
    const explanation = explainListing(profile, listing, {
      savedListings: [makeListing({ id: 's', location: 'New York', price: 510000, bedrooms: 3 })],
    });
    const contributingSum = explanation.factors
      .filter((f) => f.contributesToScore)
      .reduce((acc, f) => acc + f.points, 0);
    expect(explanation.matchScore).toBe(Math.max(0, Math.min(MAX_RECOMMENDATION_SCORE, Math.round(contributingSum))));
  });

  test('positive and negative reasons reflect the data', () => {
    const listing = makeListing({
      id: 'c',
      price: 900000,
      location: 'Los Angeles',
      bedrooms: 2,
      bathrooms: 1,
      amenities: [],
    });
    const explanation = explainListing(profile, listing);
    // Budget is above range -> a missing-fit negative reason, no positive budget reason.
    expect(explanation.positiveReasons.some((r) => r.includes('budget'))).toBe(false);
    // Photos are present on the listing -> a real quality detail reason.
    expect(explanation.positiveReasons).toContain('Has photos');
    expect(explanation.negativeReasons.length).toBeGreaterThan(0);
    expect(explanation.negativeReasons).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/above your budget/),
        expect.stringMatching(/doesn't match/),
        expect.stringMatching(/below your minimum/),
        expect.stringMatching(/Missing your preferred amenities/),
      ]),
    );
  });

  test('empty preferences are explained neutrally with no negative reasons', () => {
    const listing = makeListing({ id: 'c', featured: true, image_urls: ['a.jpg', 'b.jpg'], description: 'A'.repeat(130) });
    const explanation = explainListing(emptyProfile, listing);
    expect(explanation.negativeReasons).toEqual([]);
    expect(explanation.matchScore).toBe(scoreListing(emptyProfile, listing).score);
    expect(explanation.factors.filter((f) => f.contributesToScore).length).toBe(6);
  });

  test('no history yields no similarity factors', () => {
    const explanation = explainListing(emptyProfile, makeListing({ id: 'c' }), {});
    expect(explanation.factors.find((f) => f.name === 'saved_property_similarity')).toBeUndefined();
    expect(explanation.factors.find((f) => f.name === 'recently_viewed_similarity')).toBeUndefined();
    expect(explanation.matchScore).toBe(scoreListing(emptyProfile, makeListing({ id: 'c' })).score);
  });

  test('saved-property similarity surfaces for similar saved listings', () => {
    const saved = [makeListing({ id: 's1', location: 'New York', price: 510000, bedrooms: 3 })];
    const listing = makeListing({ id: 'c1', price: 500000, location: 'New York', bedrooms: 3, amenities: ['pool'] });
    const explanation = explainListing(profile, listing, { savedListings: saved });
    const sim = explanation.factors.find((f) => f.name === 'saved_property_similarity')!;
    expect(sim).toBeDefined();
    expect(sim.contributesToScore).toBe(false);
    expect(sim.points).toBe(RECOMMENDATION_WEIGHTS.quality); // 1 of 1 similar
    expect(sim.reason).toMatch(/Similar to 1 of your 1 saved property/);
    expect(explanation.matchScore).toBe(scoreListing(profile, listing).score);
  });

  test('saved-property similarity reports missing fit when nothing resembles the candidate', () => {
    const saved = [makeListing({ id: 's1', location: 'Los Angeles', price: 2000000, bedrooms: 5 })];
    const listing = makeListing({ id: 'c1', price: 500000, bedrooms: 3, amenities: ['pool'] });
    const explanation = explainListing(profile, listing, { savedListings: saved });
    const sim = explanation.factors.find((f) => f.name === 'saved_property_similarity')!;
    expect(sim.points).toBe(0);
    expect(sim.negativeReason).toMatch(/Doesn't resemble your 1 saved property/);
  });

  test('recently-viewed similarity uses viewed listings only', () => {
    const viewed = [makeListing({ id: 'v1', location: 'New York', price: 490000, bedrooms: 3 })];
    const listing = makeListing({ id: 'c1', price: 500000, location: 'New York', bedrooms: 3 });
    const explanation = explainListing(profile, listing, { viewedListings: viewed });
    const sim = explanation.factors.find((f) => f.name === 'recently_viewed_similarity')!;
    expect(sim.contributesToScore).toBe(false);
    expect(sim.reason).toMatch(/recently viewed/);
  });

  test('similarity reasons use plural form for multiple references', () => {
    const saved = [
      makeListing({ id: 's1', location: 'New York', price: 500000, bedrooms: 3 }),
      makeListing({ id: 's2', location: 'New York', price: 480000, bedrooms: 3 }),
    ];
    const listing = makeListing({ id: 'c1', price: 500000, location: 'New York', bedrooms: 3 });
    const explanation = explainListing(profile, listing, { savedListings: saved });
    const sim = explanation.factors.find((f) => f.name === 'saved_property_similarity')!;
    expect(sim.points).toBe(RECOMMENDATION_WEIGHTS.quality); // 2 of 2 similar
    expect(sim.reason).toBe('Similar to 2 of your 2 saved properties');
  });

  test('similarity missing fit uses plural form for multiple references', () => {
    const saved = [
      makeListing({ id: 's1', location: 'Los Angeles', price: 2000000, bedrooms: 5 }),
      makeListing({ id: 's2', location: 'Miami', price: 1800000, bedrooms: 6 }),
    ];
    const listing = makeListing({ id: 'c1', price: 500000, bedrooms: 3 });
    const explanation = explainListing(profile, listing, { savedListings: saved });
    const sim = explanation.factors.find((f) => f.name === 'saved_property_similarity')!;
    expect(sim.points).toBe(0);
    expect(sim.negativeReason).toBe("Doesn't resemble your 2 saved properties");
  });

  test('produces identical results on repeated calls (deterministic)', () => {
    const saved = [makeListing({ id: 's1', location: 'New York', price: 510000, bedrooms: 3 })];
    const viewed = [makeListing({ id: 'v1', location: 'New York', price: 490000, bedrooms: 3 })];
    const listing = makeListing({ id: 'c1', price: 500000, location: 'New York', bedrooms: 3, amenities: ['pool'] });
    const a = explainListing(profile, listing, { savedListings: saved, viewedListings: viewed });
    const b = explainListing(profile, listing, { savedListings: saved, viewedListings: viewed });
    expect(a).toEqual(b);
  });

  test('no random or undefined reason text is generated', () => {
    const listing = makeListing({ id: 'c', price: 500000, location: 'New York', bedrooms: 3, bathrooms: 2, amenities: ['pool'] });
    const explanation = explainListing(profile, listing, {
      savedListings: [makeListing({ id: 's', location: 'New York' })],
      viewedListings: [makeListing({ id: 'v', location: 'New York' })],
    });
    const allReasons = [...explanation.positiveReasons, ...explanation.negativeReasons];
    expect(allReasons.every((r) => typeof r === 'string' && r.length > 0)).toBe(true);
    expect(explanation.matchScore).toBe(scoreListing(profile, listing).score);
  });
});

describe('conflicting preferences', () => {
  test('strongest bedroom requirement wins across saved and saved-search signals', () => {
    const profile = derivePreferenceProfile({
      savedListings: [makeListing({ price: 500000, bedrooms: 4 })],
      savedSearches: [{ filters: { bedrooms: 2 } } as never],
    });
    expect(profile.minBedrooms).toBe(4);
  });

  test('saved-search price bounds take precedence over interacted median', () => {
    const profile = derivePreferenceProfile({
      savedListings: [makeListing({ price: 800000 })],
      savedSearches: [{ filters: { minPrice: 100000, maxPrice: 300000 } } as never],
    });
    expect(profile.budgetMin).toBe(100000);
    expect(profile.budgetMax).toBe(300000);
  });

  test('preferred amenities require majority agreement, minority amenities excluded', () => {
    const profile = derivePreferenceProfile({
      savedListings: [
        makeListing({ amenities: ['pool', 'gym'] }),
        makeListing({ amenities: ['pool', 'gym', 'parking'] }),
        makeListing({ amenities: ['pool', 'gym'] }),
        makeListing({ amenities: ['gym'] }),
      ],
    });
    expect(profile.preferredAmenities).toContain('pool');
    expect(profile.preferredAmenities).toContain('gym');
    expect(profile.preferredAmenities).not.toContain('parking');
  });
});
