import { EmptyState } from '@/components/EmptyState';
import { getTrendSummary } from '@/lib/analytics-loader';
import { formatPrice } from '@/lib/utils';

export const dynamic = 'force-dynamic';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border-default bg-surface-card p-5">
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-1 text-2xl font-bold text-accent">{value}</p>
    </div>
  );
}

export default async function TrendsPage() {
  const summary = await getTrendSummary();

  if (summary.totalListings === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">Price Trends</h1>
          <p className="mt-4 text-base sm:text-lg text-text-secondary">Review market data calculated from verified listing records.</p>
        </div>
        <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card">
          <EmptyState icon="document" title="No listing data available" description="Add active listings to generate price-trend analytics." action={{ label: 'Browse properties', href: '/#listings' }} />
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">Price Trends</h1>
        <p className="mt-4 text-base sm:text-lg text-text-secondary">
          Calculated from {summary.totalListings} active listing record(s) in the live inventory. {!summary.hasEnoughData && 'More listings are needed before monthly and location trends become statistically meaningful.'}
        </p>
      </div>

      {summary.limitations.length > 0 && (
        <ul className="mx-auto mt-8 max-w-3xl space-y-2 rounded-2xl border border-warning/40 bg-warning-bg p-4 text-sm text-warning">
          {summary.limitations.map((limitation) => (
            <li key={limitation}>⚠ {limitation}</li>
          ))}
        </ul>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Average price" value={formatPrice(summary.averagePrice)} />
        <Stat label="Median price" value={formatPrice(summary.medianPrice)} />
        <Stat label="Price / sq ft (avg)" value={summary.pricePerSqftAverage ? `${formatPrice(summary.pricePerSqftAverage)}` : 'N/A'} />
        <Stat label="Listing count" value={String(summary.totalListings)} />
      </div>

      {summary.monthly.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-primary">Monthly trends</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border-default">
            <table className="w-full text-sm">
              <thead className="bg-surface-card text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Listings</th>
                  <th className="px-4 py-3">Avg price</th>
                  <th className="px-4 py-3">Median price</th>
                  <th className="px-4 py-3">$/sq ft</th>
                </tr>
              </thead>
              <tbody>
                {summary.monthly.map((m) => (
                  <tr key={m.period} className="border-t border-border-default">
                    <td className="px-4 py-3">{m.period}</td>
                    <td className="px-4 py-3">{m.count}</td>
                    <td className="px-4 py-3">{formatPrice(m.avgPrice)}</td>
                    <td className="px-4 py-3">{formatPrice(m.medianPrice)}</td>
                    <td className="px-4 py-3">{m.pricePerSqft ? formatPrice(m.pricePerSqft) : 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {summary.byLocation.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-primary">Location trends</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border-default">
            <table className="w-full text-sm">
              <thead className="bg-surface-card text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Listings</th>
                  <th className="px-4 py-3">Avg price</th>
                  <th className="px-4 py-3">Median price</th>
                </tr>
              </thead>
              <tbody>
                {summary.byLocation.map((l) => (
                  <tr key={l.location} className="border-t border-border-default">
                    <td className="px-4 py-3">{l.location}</td>
                    <td className="px-4 py-3">{l.count}</td>
                    <td className="px-4 py-3">{formatPrice(l.avgPrice)}</td>
                    <td className="px-4 py-3">{formatPrice(l.medianPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
