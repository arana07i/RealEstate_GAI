import { logger } from "@/lib/logger";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ListingStats,
  InquiryStats,
  LeadStats,
  VisitStats,
} from "./calculator";

export interface AnalyticsDateRange {
  startDate?: string;
  endDate?: string;
}

export interface PreviousPeriod {
  startDate: string;
  endDate: string;
}

export function derivePreviousPeriod(range: AnalyticsDateRange): PreviousPeriod | null {
  if (!range.startDate || !range.endDate) return null;

  const start = new Date(range.startDate);
  const end = new Date(range.endDate);
  const durationMs = end.getTime() - start.getTime();

  if (durationMs <= 0) return null;

  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(previousEnd.getTime() - durationMs);

  return {
    startDate: previousStart.toISOString(),
    endDate: previousEnd.toISOString(),
  };
}

export async function fetchListingStats(
  supabase: SupabaseClient,
  agencyId: string | undefined,
  dateRange: AnalyticsDateRange
): Promise<ListingStats> {
  let query = supabase.from("listings").select("status, draft");

  if (agencyId) query = query.eq("agency_id", agencyId);
  if (dateRange.startDate) query = query.gte("created_at", dateRange.startDate);
  if (dateRange.endDate) query = query.lte("created_at", dateRange.endDate);

  const { data, error } = await query;

  if (error) {
    logger.error("Failed to fetch listing stats", { error: error.message });
    return { total: 0, active: 0, sold: 0 };
  }

  const rows = (data ?? []) as Array<{ status: string; draft?: boolean }>;
  return {
    total: rows.length,
    active: rows.filter((l) => l.status === "active" && !l.draft).length,
    sold: rows.filter((l) => l.status === "sold").length,
  };
}

export async function fetchInquiryStats(
  supabase: SupabaseClient,
  agencyId: string | undefined,
  dateRange: AnalyticsDateRange
): Promise<InquiryStats> {
  let query = supabase.from("inquiries").select("status");

  if (agencyId) query = query.eq("agency_id", agencyId);
  if (dateRange.startDate) query = query.gte("created_at", dateRange.startDate);
  if (dateRange.endDate) query = query.lte("created_at", dateRange.endDate);

  const { data, error } = await query;

  if (error) {
    logger.error("Failed to fetch inquiry stats", { error: error.message });
    return { total: 0, newCount: 0, contacted: 0, closedCount: 0, spamCount: 0 };
  }

  const rows = (data ?? []) as Array<{ status: string }>;
  return {
    total: rows.length,
    newCount: rows.filter((i) => i.status === "new").length,
    contacted: rows.filter((i) => i.status === "contacted").length,
    closedCount: rows.filter((i) => i.status === "closed").length,
    spamCount: rows.filter((i) => i.status === "spam").length,
  };
}

export async function fetchLeadStats(
  supabase: SupabaseClient,
  agencyId: string | undefined,
  dateRange: AnalyticsDateRange
): Promise<LeadStats> {
  let query = supabase.from("leads").select("status");

  if (agencyId) query = query.eq("agency_id", agencyId);
  if (dateRange.startDate) query = query.gte("created_at", dateRange.startDate);
  if (dateRange.endDate) query = query.lte("created_at", dateRange.endDate);

  const { data, error } = await query;

  if (error) {
    logger.error("Failed to fetch lead stats", { error: error.message });
    return { total: 0, won: 0 };
  }

  const rows = (data ?? []) as Array<{ status: string }>;
  return {
    total: rows.length,
    won: rows.filter((l) => l.status === "closed_won").length,
  };
}

export async function fetchVisitStats(
  supabase: SupabaseClient,
  agencyId: string | undefined,
  dateRange: AnalyticsDateRange
): Promise<VisitStats> {
  let query = supabase.from("visits").select("status");

  if (agencyId) query = query.eq("agency_id", agencyId);
  if (dateRange.startDate) query = query.gte("scheduled_at", dateRange.startDate);
  if (dateRange.endDate) query = query.lte("scheduled_at", dateRange.endDate);

  const { data, error } = await query;

  if (error) {
    logger.error("Failed to fetch visit stats", { error: error.message });
    return { total: 0, completed: 0, scheduled: 0, cancelled: 0, rescheduled: 0 };
  }

  const rows = (data ?? []) as Array<{ status: string }>;
  return {
    total: rows.length,
    completed: rows.filter((v) => v.status === "completed").length,
    scheduled: rows.filter((v) => v.status === "scheduled").length,
    cancelled: rows.filter((v) => v.status === "cancelled").length,
    rescheduled: rows.filter((v) => v.status === "rescheduled").length,
  };
}

export async function fetchVisitorCount(
  supabase: SupabaseClient,
  agencyId: string | undefined,
  dateRange: AnalyticsDateRange
): Promise<number> {
  let query = supabase.from("page_views").select("id", { count: "exact", head: true });
  if (agencyId) query = query.eq("agency_id", agencyId);
  if (dateRange.startDate) query = query.gte("created_at", dateRange.startDate);
  if (dateRange.endDate) query = query.lte("created_at", dateRange.endDate);

  const { count, error } = await query;

  if (error) {
    logger.error("Failed to fetch visitor count", { error: error.message });
    return 0;
  }

  return count ?? 0;
}

export async function fetchPropertyViewsCount(
  supabase: SupabaseClient,
  agencyId: string | undefined,
  dateRange: AnalyticsDateRange
): Promise<number> {
  let query = supabase.from("property_views").select("id", { count: "exact", head: true });
  if (agencyId) query = query.eq("agency_id", agencyId);
  if (dateRange.startDate) query = query.gte("created_at", dateRange.startDate);
  if (dateRange.endDate) query = query.lte("created_at", dateRange.endDate);

  const { count, error } = await query;

  if (error) {
    logger.error("Failed to fetch property views count", { error: error.message });
    return 0;
  }

  return count ?? 0;
}

export async function fetchAgentRankings(
  supabase: SupabaseClient,
  agencyId: string | undefined
): Promise<Array<{ agent_id: string; status: string; agent?: Array<{ full_name?: string }> }>> {
  let query = supabase
    .from("visits")
    .select(`agent_id, status, agent:profiles(full_name)`);

  if (agencyId) {
    query = query.eq("agency_id", agencyId);
  }

  const { data, error } = await query;

  if (error || !data) {
    logger.error("Failed to fetch agent rankings", { error });
    return [];
  }

  return data as Array<{ agent_id: string; status: string; agent?: Array<{ full_name?: string }> }>;
}

export async function fetchBookingTrends(
  supabase: SupabaseClient,
  agencyId: string | undefined
): Promise<Array<{ date: string; count: number }>> {
  let query = supabase
    .from("visits")
    .select("scheduled_at")
    .order("scheduled_at", { ascending: true });

  if (agencyId) query = query.eq("agency_id", agencyId);

  const { data, error } = await query;

  if (error || !data) {
    logger.error("Failed to fetch booking trends", { error });
    return [];
  }

  const dateCounts: Record<string, number> = {};
  for (const visit of data as { scheduled_at: string }[]) {
    const date = visit.scheduled_at.split("T")[0];
    dateCounts[date] = (dateCounts[date] ?? 0) + 1;
  }

  return Object.entries(dateCounts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

export async function fetchRevenueData(
  supabase: SupabaseClient,
  agencyId: string | undefined
): Promise<Array<{ month: string; revenue: number; bookings: number; avgBooking: number }>> {
  const now = new Date();
  const months: Array<{ month: string; revenue: number; bookings: number; avgBooking: number }> = [];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

    let bookingsQuery = supabase
      .from("visits")
      .select("id", { count: "exact", head: true })
      .gte("scheduled_at", date.toISOString())
      .lt("scheduled_at", nextMonth.toISOString());

    if (agencyId) {
      bookingsQuery = bookingsQuery.eq("agency_id", agencyId);
    }

    const { count: bookings } = await bookingsQuery;

    months.push({
      month: monthNames[date.getMonth()],
      revenue: 0,
      bookings: bookings ?? 0,
      avgBooking: 0,
    });
  }

  return months;
}
