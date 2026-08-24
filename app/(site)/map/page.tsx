import { EmptyState } from '@/components/EmptyState';

export default function MapPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">Map View</h1>
        <p className="mt-4 text-lg text-text-secondary">Explore published properties by location.</p>
      </div>

      <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card">
        <EmptyState
          icon="map"
          title="Map integration is not configured"
          description="Connect a geocoding and map provider to display verified listing locations here. Browse the available properties while map services are being configured."
          action={{ label: 'Browse properties', href: '/#listings' }}
        />
      </section>
    </div>
  );
}
