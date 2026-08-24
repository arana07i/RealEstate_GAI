import { EmptyState } from '@/components/EmptyState';
import { getListings } from '@/lib/listings';
import ComparisonTool, { type ComparisonProperty } from './ComparisonTool';

export const dynamic = 'force-dynamic';

export default async function ComparisonPage() {
  const { data: listings } = await getListings({}, undefined, 1, 50);

  const properties: ComparisonProperty[] = listings.map((l) => ({
    id: l.id,
    title: l.title,
    location: l.location,
    price: l.price,
    bedrooms: l.bedrooms ?? 0,
    bathrooms: l.bathrooms ?? 0,
    area_sqft: l.area_sqft ?? 0,
    image: l.image_urls?.[0] ?? '/images/placeholder-property.svg',
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">Property Comparison</h1>
        <p className="mt-4 text-base sm:text-lg text-text-secondary">Compare properties side by side to find your perfect match</p>
      </div>

      {properties.length === 0 ? (
        <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card">
          <EmptyState icon="search" title="No properties available" description="Add active listings to compare them here." action={{ label: 'Browse properties', href: '/#listings' }} />
        </section>
      ) : (
        <ComparisonTool properties={properties} />
      )}
    </div>
  );
}
