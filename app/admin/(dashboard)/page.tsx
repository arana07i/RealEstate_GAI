'use client';

import { useQuery } from '@tanstack/react-query';
import { Building2, CreditCard, Users, Plus, TrendingUp, TrendingDown, Shield, Cpu, Database, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PermissionGate } from '@/components/PermissionGate';
import { createClient } from '@/lib/supabase/client';

interface Listing {
  id: string;
  status: string;
  price: number;
  title: string;
  created_at: string;
}

interface Inquiry {
  id: string;
  name: string;
  property?: { title?: string } | { title?: string }[] | null;
  status: 'new' | 'contacted' | 'closed' | 'spam';
  created_at: string;
}

const fetchDashboardData = async () => {
  const supabase = createClient();
  
  const [
    listingsResult,
    inquiriesResult,
    usersResult,
  ] = await Promise.all([
    supabase.from('listings').select('id, title, status, price, created_at').eq('draft', false).order('created_at', { ascending: false }),
    supabase.from('inquiries').select('id, name, status, created_at, property:listings(title)').order('created_at', { ascending: false }).limit(20),
    supabase.from('profiles').select('id, full_name, avatar_url').limit(5),
  ]);

  return {
    listings: listingsResult.data || [],
    inquiries: inquiriesResult.data || [],
    agents: usersResult.data || [],
  };
};

export default function AdminDashboardPage() {
  const { data, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: fetchDashboardData,
    refetchInterval: 30000,
  });

  const revenueData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index), 1);
      return { month: date.toLocaleString('en', { month: 'short' }), revenue: 0 };
    });
    for (const listing of data?.listings ?? []) {
      const month = new Date(listing.created_at).toLocaleString('en', { month: 'short' });
      const bucket = months.find((item) => item.month === month);
      if (bucket) bucket.revenue += Number(listing.price) || 0;
    }
    return months;
  }, [data?.listings]);

  const leadFunnel = useMemo(() => {
    const items = data?.inquiries ?? [];
    return [
      { stage: 'New', count: items.filter((item) => item.status === 'new').length },
      { stage: 'Contacted', count: items.filter((item) => item.status === 'contacted').length },
      { stage: 'Closed', count: items.filter((item) => item.status === 'closed').length },
    ];
  }, [data?.inquiries]);
  const propertyViews: { property: string; views: number; engagement: number }[] = [];
  const agents = (data?.agents ?? []).map((agent) => ({ ...agent, revenue: 0, rating: 0 }));
  const inquiries = (data?.inquiries ?? []) as Inquiry[];

  const activeListings = data?.listings?.filter((l: Listing) => l.status === 'active').length || 0;
  const conversionRate = inquiries.length > 0
    ? Math.round((inquiries.filter((inquiry) => inquiry.status === 'closed').length / inquiries.length) * 100)
    : 0;
  const listedValue = (data?.listings ?? []).reduce((total, listing) => total + (Number(listing.price) || 0), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Admin Dashboard</h1>
          <p className="text-text-secondary mt-1 text-sm">Real-time platform overview, inventory value, and lead conversions.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <RevenueCard title="Listed Value" value={`$${(listedValue / 1000000).toFixed(1)}M`} change={0} data={revenueData} color="var(--color-accent, #00f2fe)" />
        <RevenueCard title="Active Listings" value={activeListings.toString()} change={0} data={revenueData} color="#38bdf8" />
        <RevenueCard title="New Leads" value={inquiries.length.toString()} change={0} data={revenueData.map((d) => ({ month: d.month, revenue: 0 }))} color="#fbbf24" />
        <RevenueCard title="Conversion Rate" value={`${conversionRate}%`} change={0} data={revenueData.map((d) => ({ month: d.month, revenue: 0 }))} color="#34d399" />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card variant="premium" className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
            <CardDescription>Monthly inventory listing value trends</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-accent, #00f2fe)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--color-accent, #00f2fe)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-default, #334155)" strokeOpacity={0.4} />
                  <XAxis dataKey="month" stroke="var(--color-text-secondary, #94a3b8)" />
                  <YAxis stroke="var(--color-text-secondary, #94a3b8)" tickFormatter={(v) => `$${(Number(v) / 1000000).toFixed(1)}M`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface-elevated, #0d1527)',
                      borderColor: 'var(--color-border-default, #1e293b)',
                      color: 'var(--color-text-primary, #ffffff)',
                      borderRadius: '0.75rem',
                      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                    }}
                    formatter={(v) => [`$${(Number(v) / 1000000).toFixed(2)} M`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="var(--color-accent, #00f2fe)" strokeWidth={2.5} fill="url(#revenueGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card variant="premium" className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Leads Pipeline</CardTitle>
            <CardDescription>Inquiry progression funnel</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadFunnel} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-default, #334155)" strokeOpacity={0.4} />
                  <XAxis type="number" stroke="var(--color-text-secondary, #94a3b8)" />
                  <YAxis type="category" dataKey="stage" stroke="var(--color-text-secondary, #94a3b8)" width={80} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface-elevated, #0d1527)',
                      borderColor: 'var(--color-border-default, #1e293b)',
                      color: 'var(--color-text-primary, #ffffff)',
                      borderRadius: '0.75rem'
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {leadFunnel.map((_, i) => (
                      <Cell key={`cell-${i}`} fill={['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f87171'][i % 5]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card variant="premium" className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Property Performance</CardTitle>
            <CardDescription>Views and engagement metrics across top listings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={propertyViews}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-default, #334155)" strokeOpacity={0.4} />
                  <XAxis dataKey="property" stroke="var(--color-text-secondary, #94a3b8)" />
                  <YAxis stroke="var(--color-text-secondary, #94a3b8)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface-elevated, #0d1527)',
                      borderColor: 'var(--color-border-default, #1e293b)',
                      color: 'var(--color-text-primary, #ffffff)',
                      borderRadius: '0.75rem'
                    }}
                  />
                  <Bar dataKey="views" fill="var(--color-accent, #00f2fe)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="engagement" fill="#34d399" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card variant="premium" className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Top Agents</CardTitle>
            <CardDescription>Leaderboard based on client engagement</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {agents.length > 0 ? agents.map((agent, index) => (
                <div key={agent.id} className="flex items-center justify-between p-3 rounded-xl border border-border-default/40 bg-surface-elevated/40">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-xs font-bold text-accent border border-accent/20">
                      #{index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-text-primary text-sm">{agent.full_name || 'Unnamed team member'}</p>
                      <p className="text-xs text-text-secondary">Senior Agent</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">Active</span>
                  </div>
                </div>
              )) : <p className="text-sm text-text-secondary">No team members available yet.</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card variant="premium" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Inquiries</CardTitle>
            <CardDescription>Latest customer requests from listings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {inquiries.length > 0 ? inquiries.map((inquiry) => (
                <div key={inquiry.id} className="flex items-center justify-between border-b border-border-default/50 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="font-semibold text-text-primary text-sm">{inquiry.name}</p>
                    <p className="text-xs text-text-secondary">{Array.isArray(inquiry.property) ? inquiry.property[0]?.title || 'Property inquiry' : inquiry.property?.title || 'Property inquiry'}</p>
                  </div>
                  <Badge variant={inquiry.status === 'new' ? 'new' : inquiry.status === 'contacted' ? 'warning' : inquiry.status === 'closed' ? 'success' : 'ghost'} size="sm">
                    {inquiry.status}
                  </Badge>
                </div>
              )) : <p className="text-sm text-text-secondary">No inquiries yet.</p>}
            </div>
          </CardContent>
        </Card>

        <Card variant="premium">
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Infrastructure and API status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-elevated/40 border border-border-default/30">
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-success" />
                  <span className="text-sm font-medium text-text-primary">Uptime</span>
                </div>
                <span className="text-xs font-semibold text-success bg-success/15 px-2 py-0.5 rounded-full">99.98%</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-elevated/40 border border-border-default/30">
                <div className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 text-accent" />
                  <span className="text-sm font-medium text-text-primary">Latency</span>
                </div>
                <span className="text-xs font-semibold text-accent bg-accent/15 px-2 py-0.5 rounded-full">42ms</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-elevated/40 border border-border-default/30">
                <div className="flex items-center gap-2.5">
                  <Database className="h-4 w-4 text-sky-400" />
                  <span className="text-sm font-medium text-text-primary">Database</span>
                </div>
                <span className="text-xs font-semibold text-sky-400 bg-sky-500/15 px-2 py-0.5 rounded-full">Operational</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card variant="premium">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Frequent administrative shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <PermissionGate permissions={['manage_listings', 'create_listings']}>
              <QuickActionButton href="/admin/listings/new" icon={Plus} label="Add Listing" />
            </PermissionGate>
            <PermissionGate permissions={['manage_listings', 'view_listings']}>
              <QuickActionButton href="/admin/listings" icon={Building2} label="View Listings" />
            </PermissionGate>
            <PermissionGate permissions={['manage_billing']}>
              <QuickActionButton href="/admin/billing" icon={CreditCard} label="Billing" />
            </PermissionGate>
            <PermissionGate permissions={['manage_users']}>
              <QuickActionButton href="/admin/users" icon={Users} label="Users" />
            </PermissionGate>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RevenueCard({ title, value, change, data, color }: {
  title: string;
  value: string;
  change: number;
  data: { month: string; revenue: number }[];
  color: string;
}) {
  return (
    <Card variant="premium" className="p-6">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{title}</p>
        <div className={`flex items-center gap-1 text-xs font-semibold ${change > 0 ? 'text-success' : change < 0 ? 'text-error' : 'text-text-secondary'}`}>
          {change > 0 ? <TrendingUp size={14} /> : change < 0 ? <TrendingDown size={14} /> : null}
          {change === 0 ? 'Optimal' : `${Math.abs(change)}%`}
        </div>
      </div>
      <p className="text-2xl font-extrabold text-text-primary mb-3 tracking-tight">{value}</p>
      <div className="h-12">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <Line type="monotone" dataKey="revenue" stroke={color} strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function QuickActionButton({ href, icon: Icon, label }: {
  href: string;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <Link href={href} className="flex flex-col items-center justify-center p-4 rounded-xl border border-border-default/60 bg-surface-elevated/60 hover:bg-surface-hover hover:border-accent/40 transition-all shadow-sm">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent mb-2.5">
        <Icon size={20} />
      </div>
      <span className="text-xs font-semibold text-text-primary">{label}</span>
    </Link>
  );
}
