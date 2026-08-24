import { describe, expect, test } from 'vitest';
import {
  safeDivide,
  percentageChange,
  calculateListingStats,
  calculateInquiryStats,
  calculateLeadStats,
  calculateVisitStats,
  calculateConversionMetrics,
  calculateTimePeriodComparison,
  calculateStats,
  calculateFunnelStages,
  calculateAgentRankings,
} from './calculator';

describe('safeDivide', () => {
  test('returns quotient when denominator is non-zero', () => {
    expect(safeDivide(10, 2)).toBe(5);
  });

  test('returns 0 when denominator is zero', () => {
    expect(safeDivide(10, 0)).toBe(0);
  });

  test('returns 0 when both are zero', () => {
    expect(safeDivide(0, 0)).toBe(0);
  });

  test('handles negative denominator', () => {
    expect(safeDivide(10, -2)).toBe(-5);
  });
});

describe('percentageChange', () => {
  test('computes increase', () => {
    expect(percentageChange(110, 100)).toBe(10);
  });

  test('computes decrease', () => {
    expect(percentageChange(90, 100)).toBe(-10);
  });

  test('returns 100 when previous is 0 and current is positive', () => {
    expect(percentageChange(10, 0)).toBe(100);
  });

  test('returns 0 when both are 0', () => {
    expect(percentageChange(0, 0)).toBe(0);
  });
});

describe('calculateListingStats', () => {
  test('counts active, sold, and total listings', () => {
    const listings = [
      { status: 'active', draft: false },
      { status: 'active', draft: false },
      { status: 'sold', draft: false },
      { status: 'active', draft: true },
    ];
    const stats = calculateListingStats(listings);
    expect(stats.total).toBe(4);
    expect(stats.active).toBe(2);
    expect(stats.sold).toBe(1);
  });

  test('handles empty dataset', () => {
    const stats = calculateListingStats([]);
    expect(stats.total).toBe(0);
    expect(stats.active).toBe(0);
    expect(stats.sold).toBe(0);
  });
});

describe('calculateInquiryStats', () => {
  test('counts inquiries by status', () => {
    const inquiries = [
      { status: 'new' },
      { status: 'new' },
      { status: 'contacted' },
      { status: 'closed' },
      { status: 'spam' },
    ];
    const stats = calculateInquiryStats(inquiries);
    expect(stats.total).toBe(5);
    expect(stats.newCount).toBe(2);
    expect(stats.contacted).toBe(1);
    expect(stats.closedCount).toBe(1);
    expect(stats.spamCount).toBe(1);
  });

  test('handles empty dataset', () => {
    const stats = calculateInquiryStats([]);
    expect(stats.total).toBe(0);
    expect(stats.newCount).toBe(0);
  });
});

describe('calculateLeadStats', () => {
  test('counts total and won leads', () => {
    const leads = [
      { status: 'new' },
      { status: 'closed_won' },
      { status: 'closed_lost' },
      { status: 'closed_won' },
    ];
    const stats = calculateLeadStats(leads);
    expect(stats.total).toBe(4);
    expect(stats.won).toBe(2);
  });

  test('handles empty dataset', () => {
    const stats = calculateLeadStats([]);
    expect(stats.total).toBe(0);
    expect(stats.won).toBe(0);
  });
});

describe('calculateVisitStats', () => {
  test('counts visits by status', () => {
    const visits = [
      { status: 'scheduled' },
      { status: 'completed' },
      { status: 'completed' },
      { status: 'cancelled' },
      { status: 'rescheduled' },
    ];
    const stats = calculateVisitStats(visits);
    expect(stats.total).toBe(5);
    expect(stats.completed).toBe(2);
    expect(stats.scheduled).toBe(1);
    expect(stats.cancelled).toBe(1);
    expect(stats.rescheduled).toBe(1);
  });

  test('handles empty dataset', () => {
    const stats = calculateVisitStats([]);
    expect(stats.total).toBe(0);
    expect(stats.completed).toBe(0);
  });
});

describe('calculateConversionMetrics', () => {
  test('computes inquiry-to-visit and visit conversion rates', () => {
    const metrics = calculateConversionMetrics(100, 50, 25);
    expect(metrics.inquiryToVisitRate).toBe(50);
    expect(metrics.visitConversionRate).toBe(50);
  });

  test('returns 0 for inquiry-to-visit when inquiries is 0', () => {
    const metrics = calculateConversionMetrics(0, 10, 5);
    expect(metrics.inquiryToVisitRate).toBe(0);
    expect(metrics.visitConversionRate).toBe(50);
  });

  test('returns 0 for visit conversion when visits is 0', () => {
    const metrics = calculateConversionMetrics(10, 0, 0);
    expect(metrics.inquiryToVisitRate).toBe(0);
    expect(metrics.visitConversionRate).toBe(0);
  });

  test('handles all zeros', () => {
    const metrics = calculateConversionMetrics(0, 0, 0);
    expect(metrics.inquiryToVisitRate).toBe(0);
    expect(metrics.visitConversionRate).toBe(0);
  });
});

describe('calculateTimePeriodComparison', () => {
  test('computes increase', () => {
    const result = calculateTimePeriodComparison(110, 100);
    expect(result.current).toBe(110);
    expect(result.previous).toBe(100);
    expect(result.change).toBe(10);
    expect(result.changeType).toBe('increase');
  });

  test('computes decrease', () => {
    const result = calculateTimePeriodComparison(90, 100);
    expect(result.change).toBe(-10);
    expect(result.changeType).toBe('decrease');
  });

  test('returns neutral when equal', () => {
    const result = calculateTimePeriodComparison(100, 100);
    expect(result.change).toBe(0);
    expect(result.changeType).toBe('neutral');
  });

  test('returns 100 increase from zero', () => {
    const result = calculateTimePeriodComparison(50, 0);
    expect(result.change).toBe(100);
    expect(result.changeType).toBe('increase');
  });

  test('returns 0 decrease from zero', () => {
    const result = calculateTimePeriodComparison(0, 0);
    expect(result.change).toBe(0);
    expect(result.changeType).toBe('neutral');
  });
});

describe('calculateStats', () => {
  test('computes dashboard stats with real data', () => {
    const stats = calculateStats({
      listingStats: { total: 10, active: 8, sold: 2 },
      inquiryStats: { total: 20, newCount: 10, contacted: 5, closedCount: 3, spamCount: 2 },
      leadStats: { total: 15, won: 3 },
      visitStats: { total: 12, completed: 8, scheduled: 3, cancelled: 1, rescheduled: 0 },
      visitorCount: 500,
      bookingCount: 8,
      revenue: 0,
      previousRevenue: 0,
      previousVisitorCount: 400,
      previousBookingCount: 6,
    });

    expect(stats.totalListings).toBe(8);
    expect(stats.totalInquiries).toBe(20);
    expect(stats.totalLeads).toBe(15);
    expect(stats.totalVisits).toBe(12);
    expect(stats.totalVisitors).toBe(500);
    expect(stats.totalBookings).toBe(8);
    expect(stats.conversionRate).toBeCloseTo(1.6);
    expect(stats.inquiryToVisitConversion).toBeCloseTo(60);
    expect(stats.visitConversionRate).toBeCloseTo(66.67, 1);
    expect(stats.revenueGrowth).toBe(0);
    expect(stats.visitorGrowth).toBeCloseTo(25);
    expect(stats.bookingGrowth).toBeCloseTo(33.33, 1);
  });

  test('handles zero data without division errors', () => {
    const stats = calculateStats({
      listingStats: { total: 0, active: 0, sold: 0 },
      inquiryStats: { total: 0, newCount: 0, contacted: 0, closedCount: 0, spamCount: 0 },
      leadStats: { total: 0, won: 0 },
      visitStats: { total: 0, completed: 0, scheduled: 0, cancelled: 0, rescheduled: 0 },
      visitorCount: 0,
      bookingCount: 0,
      revenue: 0,
      previousRevenue: 0,
      previousVisitorCount: 0,
      previousBookingCount: 0,
    });

    expect(stats.totalListings).toBe(0);
    expect(stats.totalInquiries).toBe(0);
    expect(stats.conversionRate).toBe(0);
    expect(stats.inquiryToVisitConversion).toBe(0);
    expect(stats.visitConversionRate).toBe(0);
    expect(stats.visitorGrowth).toBe(0);
    expect(stats.bookingGrowth).toBe(0);
    expect(stats.revenueGrowth).toBe(0);
  });
});

describe('calculateFunnelStages', () => {
  test('computes funnel with valid data', () => {
    const funnel = calculateFunnelStages(1000, 500, 200, 100, 50);
    expect(funnel[0]).toEqual({ stage: 'Website Visitors', count: 1000, conversion: 100 });
    expect(funnel[1]).toEqual({ stage: 'Property Views', count: 500, conversion: 50 });
    expect(funnel[2]).toEqual({ stage: 'Inquiries', count: 200, conversion: 40 });
    expect(funnel[3]).toEqual({ stage: 'Visits', count: 100, conversion: 50 });
    expect(funnel[4]).toEqual({ stage: 'Bookings', count: 50, conversion: 50 });
  });

  test('returns 0 conversion when upstream count is 0', () => {
    const funnel = calculateFunnelStages(0, 0, 0, 0, 0);
    expect(funnel[1].conversion).toBe(0);
    expect(funnel[2].conversion).toBe(0);
    expect(funnel[3].conversion).toBe(0);
    expect(funnel[4].conversion).toBe(0);
  });
});

describe('calculateAgentRankings', () => {
  test('ranks agents by completed visits', () => {
    const visits = [
      { agent_id: 'a1', status: 'completed', agent: [{ full_name: 'Alice' }] },
      { agent_id: 'a1', status: 'completed', agent: [{ full_name: 'Alice' }] },
      { agent_id: 'a2', status: 'completed', agent: [{ full_name: 'Bob' }] },
      { agent_id: 'a1', status: 'scheduled', agent: [{ full_name: 'Alice' }] },
    ];
    const rankings = calculateAgentRankings(visits);
    expect(rankings).toHaveLength(2);
    expect(rankings[0].id).toBe('a1');
    expect(rankings[0].name).toBe('Alice');
    expect(rankings[0].sales).toBe(2);
    expect(rankings[1].id).toBe('a2');
    expect(rankings[1].sales).toBe(1);
  });

  test('handles empty visits', () => {
    const rankings = calculateAgentRankings([]);
    expect(rankings).toHaveLength(0);
  });

  test('ignores non-completed visits', () => {
    const visits = [
      { agent_id: 'a1', status: 'scheduled', agent: [{ full_name: 'Alice' }] },
      { agent_id: 'a1', status: 'cancelled', agent: [{ full_name: 'Alice' }] },
    ];
    const rankings = calculateAgentRankings(visits);
    expect(rankings).toHaveLength(0);
  });
});
