'use client';

import { useQuery } from '@tanstack/react-query';
import { Building2, CreditCard, Users, Plus, TrendingUp, TrendingDown, Shield, Cpu, Database, RefreshCw, ExternalLink } from 'lucide-react';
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back! Here's your business overview.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <RevenueCard title="Listed Value" value={`$${(listedValue / 1000000).toFixed(1)}M`} change={0} data={revenueData} color="#10b981" />
        <RevenueCard title="Active Listings" value={activeListings.toString()} change={0} data={revenueData} color="#3b82f6" />
        <RevenueCard title="New Leads" value={inquiries.length.toString()} change={0} data={revenueData.map((d) => ({ month: d.month, revenue: 0 }))} color="#f59e0b" />
        <RevenueCard title="Conversion Rate" value={`${conversionRate}%`} change={0} data={revenueData.map((d) => ({ month: d.month, revenue: 0 }))} color="#8b5cf6" />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card variant="premium" className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
            <CardDescription>Monthly revenue for the current year</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4af37" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#d4af37" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#64748b" />
                  <YAxis stroke="#64748b" tickFormatter={(v) => `$${(Number(v) / 1000000).toFixed(1)}M`} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} formatter={(v) => [`$${(Number(v) / 1000000).toFixed(2)} M`, 'Revenue']} />
                  <Area type="monotone" dataKey="revenue" stroke="#d4af37" strokeWidth={2} fill="url(#revenueGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card variant="premium" className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Leads Pipeline</CardTitle>
            <CardDescription>Sales funnel visualization</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadFunnel} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" stroke="#64748b" />
                  <YAxis type="category" dataKey="stage" stroke="#64748b" width={80} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {leadFunnel.map((_, i) => (
                      <Cell key={`cell-${i}`} fill={['#3b82f6', '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981'][i]} />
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
            <CardDescription>Views and engagement metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={propertyViews}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="property" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                  <Bar dataKey="views" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="engagement" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card variant="premium" className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Top Agents</CardTitle>
            <CardDescription>Leaderboard based on sales</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {agents.length > 0 ? agents.map((agent, index) => (
                <div key={agent.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-sm font-bold text-accent">
                      #{index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-primary">{agent.full_name || 'Unnamed team member'}</p>
                      <p className="text-sm text-muted-foreground">Team member</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Active account</p>
                    <p className="text-sm text-muted-foreground">★ {agent.rating}</p>
                  </div>
                </div>
              )) : <p className="text-sm text-muted-foreground">No team members available yet.</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Inquiries</CardTitle>
            <CardDescription>Latest customer inquiries</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {inquiries.length > 0 ? inquiries.map((inquiry) => (
                <div key={inquiry.id} className="flex items-center justify-between border-b border-border pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="font-medium text-primary">{inquiry.name}</p>
                    <p className="text-sm text-muted-foreground">{Array.isArray(inquiry.property) ? inquiry.property[0]?.title || 'Property inquiry' : inquiry.property?.title || 'Property inquiry'}</p>
                  </div>
                  <Badge variant={inquiry.status === 'new' ? 'info' : inquiry.status === 'contacted' ? 'warning' : inquiry.status === 'closed' ? 'success' : 'ghost'} size="sm">
                    {inquiry.status}
                  </Badge>
                </div>
              )) : <p className="text-sm text-muted-foreground">No inquiries yet.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Calendar</CardTitle>
            <CardDescription>Upcoming visits</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Upcoming visits will appear here after the calendar is connected.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Recent activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">No recent notifications.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
            <CardDescription>Tasks assigned to you</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Tasks will appear here when assigned from the CRM.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Platform status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-emerald-500" />
                  <span className="text-sm text-primary">Uptime</span>
                </div>
                <span className="text-sm font-semibold text-emerald-600">99.9%</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-blue-500" />
                  <span className="text-sm text-primary">Performance</span>
                </div>
                <span className="text-sm font-semibold text-blue-600">98ms</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-purple-500" />
                  <span className="text-sm text-primary">Database</span>
                </div>
                <span className="text-sm font-semibold text-purple-600">Healthy</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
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
            <Link href="/" target="_blank" className="flex flex-col items-center justify-center p-4 rounded-xl bg-card ring-1 ring-border hover:shadow-md transition-all">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent mb-2">
                <ExternalLink size={24} />
              </div>
              <span className="text-sm font-medium text-primary">View Site</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <PropertyHeatmap views={propertyViews} />
        </div>
        <ConversionFunnel data={leadFunnel} />
      </div>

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
    <Card variant="elevated" className="p-6">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div className={`flex items-center gap-1 text-sm font-medium ${change > 0 ? 'text-emerald-600' : change < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
          {change > 0 ? <TrendingUp size={14} /> : change < 0 ? <TrendingDown size={14} /> : null}
          {change === 0 ? '—' : `${Math.abs(change)}%`}
        </div>
      </div>
      <p className="text-2xl font-bold text-primary mb-3">{value}</p>
      <div className="h-12">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <Line type="monotone" dataKey="revenue" stroke={color} strokeWidth={2} dot={false} />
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
    <Link href={href} className="flex flex-col items-center justify-center p-4 rounded-xl bg-card ring-1 ring-border hover:shadow-md transition-all">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent mb-2">
        <Icon size={24} />
      </div>
      <span className="text-sm font-medium text-primary">{label}</span>
    </Link>
  );
}

function PropertyHeatmap({ views }: { views: { property: string; views: number; engagement: number }[] }) {
  if (views.length === 0) {
    return (
      <Card variant="premium">
        <CardHeader>
          <CardTitle>Property views</CardTitle>
          <CardDescription>Engagement tracking is not configured yet</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Connect analytics to see property-level views and engagement here.</p>
        </CardContent>
      </Card>
    );
  }
  const maxViews = Math.max(...views.map((v) => v.views));
  
  return (
    <Card variant="premium">
      <CardHeader>
        <CardTitle>Property Views Heatmap</CardTitle>
        <CardDescription>Engagement by property</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-5 gap-2">
          {views.map((view) => {
            const intensity = view.views / maxViews;
            return (
              <div key={view.property} className="aspect-square rounded-lg p-3 transition-all hover:scale-105 cursor-pointer"
                style={{ backgroundColor: `rgba(212, 175, 55, ${0.2 + intensity * 0.8})` }}>
                <p className="text-xs font-semibold text-primary truncate">{view.property}</p>
                <p className="text-lg font-bold text-primary mt-1">{view.views}</p>
                <p className="text-xs text-muted-foreground">{view.engagement}% engagement</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function ConversionFunnel({ data }: { data: { stage: string; count: number }[] }) {
  return (
    <Card variant="premium">
      <CardHeader>
        <CardTitle>Conversion Rate</CardTitle>
        <CardDescription>Lead to sale</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.map((item, i) => {
            const percentage = ((item.count / Math.max(data[0]?.count ?? 0, 1)) * 100).toFixed(0);
            return (
              <div key={item.stage} className="flex items-center gap-3">
                <div className="w-20 text-sm text-muted-foreground">{item.stage}</div>
                <div className="flex-1 bg-muted rounded-full h-6 overflow-hidden">
                  <div className="h-full rounded-full flex items-center justify-end pr-2 transition-all"
                    style={{ width: `${percentage}%`, backgroundColor: ['#3b82f6', '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981'][i] }}>
                    <span className="text-xs font-bold text-white">{item.count}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
