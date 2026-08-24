import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock } from './test-helpers/mock-supabase';
import type { Inquiry, InquiryStatus } from './types';

vi.mock('@/lib/supabase/server');

import { createClient } from '@/lib/supabase/server';
import {
  getInquiries,
  getInquiriesPaginated,
  getInquiryStats,
  updateInquiryStatus,
} from './inquiries';

function mockInquiry(overrides: Partial<Inquiry> = {}): Inquiry {
  return {
    id: overrides.id ?? 'inquiry-1',
    agency_id: 'agency-1',
    property_id: overrides.property_id ?? null,
    name: overrides.name ?? 'Jane Doe',
    email: overrides.email ?? 'jane@example.com',
    phone: overrides.phone ?? '+12025550100',
    message: overrides.message ?? 'I would like to schedule a viewing.',
    status: overrides.status ?? 'new',
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    created_by: 'u',
    ...overrides,
  } as Inquiry;
}

describe('inquiries data access', () => {
  beforeEach(() => vi.clearAllMocks());

  function setup(table: string, data: unknown, error: { message: string } | null = null, count?: number) {
    const mock = createSupabaseMock({
      responses: { [table]: [{ data, error, count: count ?? (Array.isArray(data) ? data.length : null) }] },
    });
    vi.mocked(createClient).mockResolvedValue(mock as never);
    return mock;
  }

  describe('getInquiries', () => {
    test('returns inquiries filtered by status and agency', async () => {
      const rows = [mockInquiry({ status: 'new' }), mockInquiry({ id: 'i2', status: 'new' })];
      setup('inquiries', rows);

      const result = await getInquiries('new', 'agency-1');
      expect(result).toHaveLength(2);
    });

    test('returns empty array when query errors', async () => {
      setup('inquiries', null, { message: 'db error' });
      const result = await getInquiries(undefined, 'agency-1');
      expect(result).toEqual([]);
    });
  });

  describe('getInquiriesPaginated', () => {
    test('returns paginated inquiries with totals', async () => {
      const rows = Array.from({ length: 5 }, (_, i) => mockInquiry({ id: `i${i}` }));
      setup('inquiries', rows, null, 25);

      const result = await getInquiriesPaginated(undefined, 'agency-1', 1, 20);
      expect(result.data).toHaveLength(5);
      expect(result.totalRecords).toBe(25);
      expect(result.totalPages).toBe(2);
    });

    test('returns empty paginated result on error', async () => {
      setup('inquiries', null, { message: 'fail' });
      const result = await getInquiriesPaginated('closed', 'agency-1');
      expect(result.data).toEqual([]);
      expect(result.totalRecords).toBe(0);
    });
  });

  describe('getInquiryStats', () => {
    test('aggregates counts by status', async () => {
      const rows = [
        mockInquiry({ status: 'new' }),
        mockInquiry({ id: 'i2', status: 'new' }),
        mockInquiry({ id: 'i3', status: 'contacted' }),
        mockInquiry({ id: 'i4', status: 'closed' }),
        mockInquiry({ id: 'i5', status: 'spam' }),
      ];
      setup('inquiries', rows);

      const stats = await getInquiryStats('agency-1');
      expect(stats).toEqual({ total: 5, newCount: 2, contacted: 1, closed: 1, spam: 1 });
    });

    test('returns zeros when query errors', async () => {
      setup('inquiries', null, { message: 'err' });
      const stats = await getInquiryStats('agency-1');
      expect(stats).toEqual({ total: 0, newCount: 0, contacted: 0, closed: 0, spam: 0 });
    });

    test('handles empty result set', async () => {
      setup('inquiries', []);
      const stats = await getInquiryStats('agency-1');
      expect(stats.total).toBe(0);
    });
  });

  describe('updateInquiryStatus', () => {
    test('returns true on successful update', async () => {
      setup('inquiries', null);

      const ok = await updateInquiryStatus('inquiry-1', 'contacted' as InquiryStatus, 'agency-1');
      expect(ok).toBe(true);
    });

    test('returns false when update fails', async () => {
      setup('inquiries', null, { message: 'constraint violation' });

      const ok = await updateInquiryStatus('inquiry-1', 'closed' as InquiryStatus, 'agency-1');
      expect(ok).toBe(false);
    });
  });
});
