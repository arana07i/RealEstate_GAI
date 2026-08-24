import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { getListingById, getListingIds } from '@/lib/listings';
import { formatPrice, formatDate, PLACEHOLDER_IMAGE } from '@/lib/utils';
import { generatePropertySchema, generateBreadcrumbSchema } from '@/lib/seo';
import { siteConfig } from '@/config/site';
import { PropertyGallery } from '@/components/PropertyGallery';
import { VideoTour } from '@/components/VideoTour';
import { VirtualTour } from '@/components/VirtualTour';
import { LocationMap } from '@/components/LocationMap';
import { AmenitiesGrid } from '@/components/AmenitiesGrid';
import { FloorPlansViewer } from '@/components/FloorPlansViewer';
import { ScheduleVisitSidebar } from '@/components/ScheduleVisitSidebar';
import { MortgageCalculator } from '@/components/MortgageCalculator';
import { EmiCalculator } from '@/components/EmiCalculator';
import { PriceSparkline } from '@/components/PriceSparkline';
import { NeighborhoodScore } from '@/components/NeighborhoodScore';
import { WalkScoreBadge } from '@/components/WalkScoreBadge';
import { AgentCard } from '@/components/AgentCard';
import { ReviewsSection } from '@/components/ReviewsSection';
import { RelatedProperties } from '@/components/RelatedProperties';
import { ShareActions } from '@/components/ShareActions';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const ids = await getListingIds();
  return ids.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingById(id);

  if (!listing) {
    return { title: 'Property Not Found' };
  }

  const description = listing.description.slice(0, 160);
  const image = listing.image_urls[0];

  return {
    title: `${listing.title} | ${siteConfig.name}`,
    description,
    openGraph: {
      title: listing.title,
      description,
      type: 'website',
      ...(image && { images: [{ url: image }] }),
    },
    twitter: {
      card: 'summary_large_image',
      site: siteConfig.socialLinks.twitter?.replace('https://twitter.com/', '@') ?? '@propertyhub',
      title: listing.title,
      description,
      ...(image && { images: [{ url: image }] }),
    },
    alternates: {
      canonical: `/listings/${listing.id}`,
    },
  };
}

export const revalidate = 60;

export default async function ListingDetailPage({ params }: PageProps) {
  const { id } = await params;
  const listing = await getListingById(id);

  if (!listing || listing.status !== 'active') {
    notFound();
  }

  const images = listing.image_urls.length > 0 ? listing.image_urls : [PLACEHOLDER_IMAGE];
  const propertySchema = generatePropertySchema(listing);
  const getBaseUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'https://propertyhub.com';

  const breadcrumbs = generateBreadcrumbSchema([
    { name: 'Home', url: `${getBaseUrl()}/` },
    { name: 'Properties', url: `${getBaseUrl()}/#listings` },
    { name: listing.title, url: `${getBaseUrl()}/listings/${listing.id}` },
  ]);

  const propertyUrl = `${getBaseUrl()}/listings/${listing.id}`;

  return (
    <article className="pb-24 pt-[72px] bg-surface min-h-screen lg:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(propertySchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />

      <PropertyGallery images={images} title={listing.title} />

      <div className="mx-auto max-w-7xl px-6 py-12">
        <Link href="/#listings" className="text-sm font-medium text-accent hover:underline">
          ← Back to Listings
        </Link>

        <div className="mt-8 grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div>
              <p className="section-eyebrow">{listing.location}</p>
              <h1 className="mt-2 text-3xl font-bold text-text-primary md:text-4xl mb-5">{listing.title}</h1>
              
              <div className="mt-4 flex items-end gap-6">
                <p className="text-3xl font-bold text-accent">{formatPrice(Number(listing.price))}</p>
                {listing.previous_price && (
                  <span className="text-lg text-text-secondary line-through">
                    was {formatPrice(listing.previous_price)}
                  </span>
                )}
              </div>

              <div className="mt-4">
                <PriceSparkline price={listing.price} previousPrice={listing.previous_price} />
              </div>

              {(listing.bedrooms || listing.bathrooms || listing.area_sqft) && (
                <ul className="mt-8 flex flex-wrap gap-8 border-y border-border py-6">
                  {listing.bedrooms != null && (
                    <li>
                      <span className="block text-2xl font-bold text-text-primary">{listing.bedrooms}</span>
                      <span className="text-sm text-text-secondary">Bedrooms</span>
                    </li>
                  )}
                  {listing.bathrooms != null && (
                    <li>
                      <span className="block text-2xl font-bold text-text-primary">{listing.bathrooms}</span>
                      <span className="text-sm text-text-secondary">Bathrooms</span>
                    </li>
                  )}
                  {listing.area_sqft != null && (
                    <li>
                      <span className="block text-2xl font-bold text-text-primary">{listing.area_sqft.toLocaleString('en-US')}</span>
                      <span className="text-sm text-text-secondary">sq ft</span>
                    </li>
                  )}
                </ul>
              )}

              <ShareActions propertyId={listing.id} propertyTitle={listing.title} propertyUrl={propertyUrl} />
            </div>

            <div className="mt-12">
              <h2 className="text-xl font-semibold text-text-primary mb-5">About This Property</h2>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-text-secondary mb-10">{listing.description}</p>
            </div>

            <AmenitiesGrid amenities={listing.amenities} />

            <FloorPlansViewer floorPlans={listing.floor_plans} />

            {listing.video_url && <VideoTour videoUrl={listing.video_url!} />}

            {listing.virtual_tour_url && <VirtualTour virtualTourUrl={listing.virtual_tour_url} />}

            <LocationMap location={listing.location} />

            <NeighborhoodScore score={listing.property_score} />

            <WalkScoreBadge />

            <AgentCard
              agentName={listing.agent_name}
              agentPhone={listing.agent_phone}
              agentAvatar={listing.agent_avatar}
              availability={listing.agent_availability}
            />

            <ReviewsSection listingId={listing.id} />

            <MortgageCalculator price={listing.price} />

            <EmiCalculator price={listing.price} />

<RelatedProperties />

            <p className="mt-8 text-sm text-text-secondary">Listed on {formatDate(listing.created_at)}</p>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="sticky top-20">
              <ScheduleVisitSidebar propertyId={listing.id} agencyId={listing.agency_id} />
            </div>
          </div>
        </div>

        <section id="schedule-visit" className="mt-12 lg:hidden">
          <ScheduleVisitSidebar propertyId={listing.id} agencyId={listing.agency_id} />
        </section>

        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface-card p-4 lg:hidden">
          <div className="flex gap-3">
            <a href="#schedule-visit" className="btn btn-primary flex-1 text-center">
              Schedule Visit
            </a>
            <a href="#property-actions" className="btn btn-outline flex w-12 items-center justify-center" aria-label="Go to save property actions">
              <Heart size={20} />
            </a>
          </div>
        </div>
      </article>
    );
}
