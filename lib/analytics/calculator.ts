export interface ListingStats {
  total: number;
  active: number;
  sold: number;
}

export interface InquiryStats {
  total: number;
  newCount: number;
  contacted: number;
  closedCount: number;
  spamCount: number;
}

export interface LeadStats {
  total: number;
  won: number;
}

export interface VisitStats {
  total: number;
  completed: number;
  scheduled: number;
  cancelled: number;
  rescheduled: number;
}

export interface ConversionMetrics {
  inquiryToVisitRate: number;
  visitConversionRate: number;
}

export interface TimePeriodComparison {
  current: number;
  previous: number;
  change: number;
  changeType: "increase" | "decrease" | "neutral";
}

export interface DashboardStats {
  totalListings: number;
  totalInquiries: number;
  totalLeads: number;
  totalVisits: number;
  totalVisitors: number;
  totalBookings: number;
  totalRevenue: number;
  conversionRate: number;
  inquiryToVisitConversion: number;
  visitConversionRate: number;
  revenueGrowth: number;
  visitorGrowth: number;
  bookingGrowth: number;
  avgSessionDuration: string;
}

export function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

export function percentageChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function calculateListingStats(listings: Array<{ status: string; draft?: boolean }>): ListingStats {
  const total = listings.length;
  const active = listings.filter((l) => l.status === "active" && !l.draft).length;
  const sold = listings.filter((l) => l.status === "sold").length;
  return { total, active, sold };
}

export function calculateInquiryStats(inquiries: Array<{ status: string }>): InquiryStats {
  const total = inquiries.length;
  return {
    total,
    newCount: inquiries.filter((i) => i.status === "new").length,
    contacted: inquiries.filter((i) => i.status === "contacted").length,
    closedCount: inquiries.filter((i) => i.status === "closed").length,
    spamCount: inquiries.filter((i) => i.status === "spam").length,
  };
}

export function calculateLeadStats(leads: Array<{ status: string }>): LeadStats {
  const total = leads.length;
  return {
    total,
    won: leads.filter((l) => l.status === "closed_won").length,
  };
}

export function calculateVisitStats(visits: Array<{ status: string }>): VisitStats {
  const total = visits.length;
  return {
    total,
    completed: visits.filter((v) => v.status === "completed").length,
    scheduled: visits.filter((v) => v.status === "scheduled").length,
    cancelled: visits.filter((v) => v.status === "cancelled").length,
    rescheduled: visits.filter((v) => v.status === "rescheduled").length,
  };
}

export function calculateConversionMetrics(inquiries: number, visits: number, completedVisits: number): ConversionMetrics {
  return {
    inquiryToVisitRate: safeDivide(visits, inquiries) * 100,
    visitConversionRate: safeDivide(completedVisits, visits) * 100,
  };
}

export function calculateTimePeriodComparison(current: number, previous: number): TimePeriodComparison {
  const change = percentageChange(current, previous);
  return {
    current,
    previous,
    change,
    changeType: change > 0 ? "increase" : change < 0 ? "decrease" : "neutral",
  };
}

export function calculateStats(args: {
  listingStats: ListingStats;
  inquiryStats: InquiryStats;
  leadStats: LeadStats;
  visitStats: VisitStats;
  visitorCount: number;
  bookingCount: number;
  revenue: number;
  previousRevenue: number;
  previousVisitorCount: number;
  previousBookingCount: number;
}): DashboardStats {
  const {
    inquiryToVisitRate,
    visitConversionRate,
  } = calculateConversionMetrics(args.inquiryStats.total, args.visitStats.total, args.visitStats.completed);

  const revenueGrowth = percentageChange(args.revenue, args.previousRevenue);
  const visitorGrowth = percentageChange(args.visitorCount, args.previousVisitorCount);
  const bookingGrowth = percentageChange(args.bookingCount, args.previousBookingCount);
  const conversionRate = safeDivide(args.bookingCount, args.visitorCount) * 100;

  return {
    totalListings: args.listingStats.active,
    totalInquiries: args.inquiryStats.total,
    totalLeads: args.leadStats.total,
    totalVisits: args.visitStats.total,
    totalVisitors: args.visitorCount,
    totalBookings: args.bookingCount,
    totalRevenue: args.revenue,
    conversionRate,
    inquiryToVisitConversion: inquiryToVisitRate,
    visitConversionRate,
    revenueGrowth,
    visitorGrowth,
    bookingGrowth,
    avgSessionDuration: "",
  };
}

export function calculateFunnelStages(
  visitors: number,
  propertyViews: number,
  inquiries: number,
  visits: number,
  bookings: number
) {
  return [
    { stage: "Website Visitors", count: visitors, conversion: 100 },
    { stage: "Property Views", count: propertyViews, conversion: safeDivide(propertyViews, visitors) * 100 },
    { stage: "Inquiries", count: inquiries, conversion: safeDivide(inquiries, propertyViews) * 100 },
    { stage: "Visits", count: visits, conversion: safeDivide(visits, inquiries) * 100 },
    { stage: "Bookings", count: bookings, conversion: safeDivide(bookings, visits) * 100 },
  ];
}

export function calculateAgentRankings(visits: Array<{ agent_id: string; status: string; agent?: Array<{ full_name?: string }> }>) {
  const agentStats: Record<string, { name: string; completed: number }> = {};

  for (const visit of visits) {
    if (visit.status !== "completed") continue;
    const agentId = visit.agent_id;
    if (!agentStats[agentId]) {
      agentStats[agentId] = {
        name: visit.agent?.[0]?.full_name ?? "Unknown",
        completed: 0,
      };
    }
    agentStats[agentId].completed += 1;
  }

  return Object.entries(agentStats)
    .map(([id, stats]) => ({
      id,
      name: stats.name,
      sales: stats.completed,
      revenue: 0,
      rating: 0,
      growth: 0,
    }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 5);
}
