import { describe, expect, test } from 'vitest';
import {
  ListingSchema,
  InquirySchema,
  InquiryStatusSchema,
  AgencySettingsSchema,
  StripeCheckoutSchema,
  UserCreateSchema,
  LeadCreateSchema,
  LeadUpdateSchema,
  LeadFiltersSchema,
  LeadNoteCreateSchema,
  SavedSearchCreateSchema,
  ReviewCreateSchema,
} from './validations';

describe('ListingSchema', () => {
  test('validates correct listing data', () => {
    const validData = {
      title: 'Test Property',
      description: 'A beautiful property',
      price: 500000,
      location: 'New York',
      bedrooms: 3,
      bathrooms: 2,
      area_sqft: 1500,
      status: 'active' as const,
      featured: false,
      draft: false,
      image_urls: ['https://example.com/image.jpg'],
    };
    const result = ListingSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  test('rejects invalid price', () => {
    const invalidData = {
      title: 'Test',
      description: 'Test',
      price: -100,
      location: 'Test',
      image_urls: ['https://example.com/image.jpg'],
    };
    const result = ListingSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  test('rejects empty title', () => {
    const invalidData = {
      title: '',
      description: 'Test',
      price: 100000,
      location: 'Test',
      image_urls: ['https://example.com/image.jpg'],
    };
    const result = ListingSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe('InquirySchema', () => {
  test('validates correct inquiry data', () => {
    const validData = {
      agency_id: '00000000-0000-0000-0000-000000000001',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '+1234567890',
      message: 'I am interested in this property',
    };
    const result = InquirySchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  test('rejects invalid email', () => {
    const invalidData = {
      agency_id: '00000000-0000-0000-0000-000000000001',
      name: 'John Doe',
      email: 'invalid-email',
      phone: '+1234567890',
      message: 'Test message',
    };
    const result = InquirySchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  test('rejects short phone number', () => {
    const invalidData = {
      agency_id: '00000000-0000-0000-0000-000000000001',
      name: 'John Doe',
      email: 'john@example.com',
      phone: '123',
      message: 'Test message',
    };
    const result = InquirySchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe('InquiryStatusSchema', () => {
  test('validates status enum values', () => {
    const validStatuses = ['new', 'contacted', 'closed', 'spam'] as const;
    validStatuses.forEach((status) => {
      const result = InquiryStatusSchema.safeParse({ status });
      expect(result.success).toBe(true);
    });
  });

  test('rejects invalid status', () => {
    const result = InquiryStatusSchema.safeParse({ status: 'invalid' });
    expect(result.success).toBe(false);
  });
});

describe('AgencySettingsSchema', () => {
  test('validates optional fields', () => {
    const validData = { name: 'Test Agency' };
    const result = AgencySettingsSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('StripeCheckoutSchema', () => {
  test('validates tier values', () => {
    const tiers = ['starter', 'professional', 'enterprise'] as const;
    tiers.forEach((tier) => {
      const result = StripeCheckoutSchema.safeParse({ tier });
      expect(result.success).toBe(true);
    });
  });

  test('rejects invalid tier', () => {
    const result = StripeCheckoutSchema.safeParse({ tier: 'invalid' });
    expect(result.success).toBe(false);
  });
});

describe('UserCreateSchema', () => {
  test('validates user creation', () => {
    const validData = {
      email: 'user@example.com',
      role: 'agent' as const,
    };
    const result = UserCreateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('LeadCreateSchema', () => {
  test('validates lead creation', () => {
    const validData = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
      phone: '+12345678901',
      status: 'new' as const,
      source: 'website' as const,
    };
    const result = LeadCreateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  test('validates with tag_ids', () => {
    const validData = {
      first_name: 'John',
      last_name: 'Doe',
      tag_ids: ['aaaa0000-0000-0000-0000-000000000001'],
    };
    const result = LeadCreateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('LeadUpdateSchema', () => {
  test('validates partial update', () => {
    const validData = { status: 'qualified' as const };
    const result = LeadUpdateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('LeadFiltersSchema', () => {
  test('validates empty filters', () => {
    const result = LeadFiltersSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  test('validates with status array', () => {
    const result = LeadFiltersSchema.safeParse({
      status: ['new', 'qualified'],
    });
    expect(result.success).toBe(true);
  });
});

describe('LeadNoteCreateSchema', () => {
  test('validates note creation', () => {
    const validData = {
      lead_id: '11111111-1111-1111-1111-111111111111',
      content: 'Follow up scheduled',
    };
    const result = LeadNoteCreateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('SavedSearchCreateSchema', () => {
  test('validates search creation', () => {
    const validData = {
      name: 'My Search',
      filters: { location: 'New York' },
    };
    const result = SavedSearchCreateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});

describe('ReviewCreateSchema', () => {
  test('validates review with invalid rating', () => {
    const invalidData = {
      listing_id: '11111111-1111-1111-1111-111111111111',
      rating: 6, // Invalid - should be 1-5
    };
    const result = ReviewCreateSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  test('validates review with valid rating', () => {
    const validData = {
      listing_id: '11111111-1111-1111-1111-111111111111',
      rating: 4,
      comment: 'Great property!',
    };
    const result = ReviewCreateSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });
});