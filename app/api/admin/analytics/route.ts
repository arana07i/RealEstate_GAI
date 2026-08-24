import { NextResponse, type NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/authorize';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';
import {
  calculateStats,
  calculateFunnelStages,
  calculateAgentRankings,
  calculateTimePeriodComparison,
} from '@/lib/analytics/calculator';
import {
  fetchListingStats,
  fetchInquiryStats,
  fetchLeadStats,
  fetchVisitStats,
  fetchVisitorCount,
  fetchPropertyViewsCount,
  fetchAgentRankings,
  fetchBookingTrends,
  fetchRevenueData,
  derivePreviousPeriod,
  type AnalyticsDateRange,
} from '@/lib/analytics/repository';

interface AnalyticsQuery {
  startDate?: string;
  endDate?: string;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requirePermission(request, 'view_analytics');
    const searchParams = request.nextUrl.searchParams;

    const query: AnalyticsQuery = {
      startDate: searchParams.get('startDate') ?? undefined,
      endDate: searchParams.get('endDate') ?? undefined,
    };

    const supabase = await createClient();
    const agencyId = user.agency_id ?? undefined;
    const dateRange: AnalyticsDateRange = {
      startDate: query.startDate,
      endDate: query.endDate,
    };

    const previousPeriod = derivePreviousPeriod(dateRange);

    const [
      listingStats,
      inquiryStats,
      leadStats,
      visitStats,
      visitorCount,
      propertyViewsCount,
      previousVisitorCount,
      previousListingStats,
      previousInquiryStats,
      previousVisitStats,
      revenueData,
      trafficSources,
      cityPerformance,
      propertyPerformance,
      agentRankingsRaw,
      bookingTrends,
    ] = await Promise.all([
      fetchListingStats(supabase, agencyId, dateRange),
      fetchInquiryStats(supabase, agencyId, dateRange),
      fetchLeadStats(supabase, agencyId, dateRange),
      fetchVisitStats(supabase, agencyId, dateRange),
      fetchVisitorCount(supabase, agencyId, dateRange),
      fetchPropertyViewsCount(supabase, agencyId, dateRange),
      previousPeriod
        ? fetchVisitorCount(supabase, agencyId, previousPeriod)
        : Promise.resolve(0),
      previousPeriod
        ? fetchListingStats(supabase, agencyId, previousPeriod)
        : Promise.resolve({ total: 0, active: 0, sold: 0 }),
      previousPeriod
        ? fetchInquiryStats(supabase, agencyId, previousPeriod)
        : Promise.resolve({ total: 0, newCount: 0, contacted: 0, closedCount: 0, spamCount: 0 }),
      previousPeriod
        ? fetchVisitStats(supabase, agencyId, previousPeriod)
        : Promise.resolve({ total: 0, completed: 0, scheduled: 0, cancelled: 0, rescheduled: 0 }),
      fetchRevenueData(supabase, agencyId),
      getTrafficSources(supabase, agencyId),
      getCityPerformance(supabase, agencyId),
      getPropertyPerformance(supabase, agencyId),
      fetchAgentRankings(supabase, agencyId),
      fetchBookingTrends(supabase, agencyId),
    ]);

    const stats = calculateStats({
      listingStats,
      inquiryStats,
      leadStats,
      visitStats,
      visitorCount,
      bookingCount: visitStats.completed,
      revenue: 0,
      previousRevenue: 0,
      previousVisitorCount,
      previousBookingCount: previousVisitStats.completed,
    });

    const funnelData = calculateFunnelStages(
      visitorCount,
      propertyViewsCount,
      inquiryStats.total,
      visitStats.total,
      visitStats.completed
    );

    const agentRankings = calculateAgentRankings(agentRankingsRaw);

    const listingsComparison = calculateTimePeriodComparison(listingStats.active, previousListingStats.active);
    const inquiriesComparison = calculateTimePeriodComparison(inquiryStats.total, previousInquiryStats.total);
    const visitsComparison = calculateTimePeriodComparison(visitStats.total, previousVisitStats.total);
    const visitorsComparison = calculateTimePeriodComparison(visitorCount, previousVisitorCount);

    return NextResponse.json({
      stats,
      revenueData,
      trafficSources,
      funnelData,
      cityPerformance,
      propertyPerformance,
      agentRankings,
      bookingTrends,
      comparisons: {
        listings: listingsComparison,
        inquiries: inquiriesComparison,
        visits: visitsComparison,
        visitors: visitorsComparison,
      },
      conversion: {
        inquiryToVisit: stats.inquiryToVisitConversion,
        visitConversion: stats.visitConversionRate,
      },
    });
  } catch (error) {
    if (error instanceof Error && (error.name === 'ForbiddenError' || error.name === 'UnauthorizedError')) {
      return NextResponse.json({ error: error.message }, { status: error.name === 'ForbiddenError' ? 403 : 401 });
    }
    logger.error('Failed to fetch analytics', { error: (error as Error).message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function getTrafficSources(
  supabase: Awaited<ReturnType<typeof createClient>>,
  agencyId: string | undefined
): Promise<Array<{ source: string; visitors: number; percentage: number; color: string }>> {
  let query = supabase.from('page_views').select('source', { count: 'exact' });

  if (agencyId) {
    query = query.eq('agency_id', agencyId);
  }

  const { data, error } = await query;

  if (error || !data || data.length === 0) {
    return [];
  }

  const sourceCounts: Record<string, number> = {};
  for (const row of data as { source: string }[]) {
    sourceCounts[row.source] = (sourceCounts[row.source] ?? 0) + 1;
  }

  const total = Object.values(sourceCounts).reduce((sum, v) => sum + v, 0);
  const colors: Record<string, string> = {
    direct: '#3b82f6',
    organic: '#10b981',
    social: '#8b5cf6',
    referral: '#f59e0b',
    paid: '#06b6d4',
  };

  return Object.entries(sourceCounts).map(([source, visitors]) => ({
    source: source.charAt(0).toUpperCase() + source.slice(1),
    visitors,
    percentage: total > 0 ? (visitors / total) * 100 : 0,
    color: colors[source.toLowerCase()] ?? '#64748b',
  }));
}

async function getCityPerformance(
  supabase: Awaited<ReturnType<typeof createClient>>,
  agencyId: string | undefined
): Promise<Array<{ city: string; properties: number; bookings: number; revenue: number; growth: number }>> {
  let query = supabase.from('listings').select('location, price, status');
  if (agencyId) query = query.eq('agency_id', agencyId);

  const { data, error } = await query;

  if (error || !data) {
    return [];
  }

  const cityStats: Record<string, { properties: number; revenue: number }> = {};
  for (const listing of data as { location: string; price: number; status: string }[]) {
    if (!cityStats[listing.location]) {
      cityStats[listing.location] = { properties: 0, revenue: 0 };
    }
    cityStats[listing.location].properties += 1;
  }

  return Object.entries(cityStats)
    .map(([city, stats]) => ({
      city,
      properties: stats.properties,
      bookings: 0,
      revenue: stats.revenue,
      growth: 0,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
}

async function getPropertyPerformance(
  supabase: Awaited<ReturnType<typeof createClient>>,
  agencyId: string | undefined
): Promise<Array<{ property: string; views: number; bookings: number; revenue: number; previousRevenue: number; conversion: number }>> {
  let query = supabase.from('listings').select('id, title, price, previous_price, status, created_at');
  if (agencyId) query = query.eq('agency_id', agencyId);

  const { data, error } = await query;

  if (error || !data) {
    return [];
  }

  const properties = await Promise.all(
    (data as { id: string; title: string; price: number; previous_price?: number | null; status: string; created_at: string }[])
      .sort((a, b) => (b.status === 'sold' ? 1 : 0) - (a.status === 'sold' ? 1 : 0))
      .slice(0, 5)
      .map(async (listing) => {
        let viewsQuery = supabase.from('property_views').select('id', { count: 'exact', head: true }).eq('listing_id', listing.id);
        if (agencyId) viewsQuery = viewsQuery.eq('agency_id', agencyId);

        const { count: views } = await viewsQuery;

        return {
          property: listing.title,
          views: views ?? 0,
          bookings: 0,
          revenue: 0,
          previousRevenue: 0,
          conversion: 0,
        };
      })
  );

  return properties;
}
