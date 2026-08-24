import Link from 'next/link';
import { PRICING_TIERS } from '@/lib/billing';
import { getListings } from '@/lib/listings';
import ListingCard from '@/components/ListingCard';
import { ListingFilters } from '@/lib/types';
import { generateFAQSchema, getOrganizationSchema } from '@/lib/seo';
import { EmptyState } from '@/components/EmptyState';
import { ListingPagination } from '@/components/ListingPagination';
import { HeroSection } from '@/components/HeroSection';
import { FAQItem } from '@/components/FAQAccordion';
import { PricingCard } from '@/components/PricingCard';
import { siteConfig } from '@/config/site';
import { getSiteUrl } from '@/lib/env';
import { MessageSquare, Lock, BarChart3, Video, Calendar, FileText, Bot, Building2, ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';

export const metadata = {
  title: 'PropertyHub | Modern Real Estate Platform',
  description: 'Professional real estate platform for agencies worldwide. Discover premium properties, manage listings, and connect with buyers.',
  keywords: 'real estate, property, housing, commercial, residential, agency, CRM, listings, virtual tours',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: siteConfig.name,
    images: [{ url: siteConfig.seo.ogImage }],
  },
  twitter: {
    card: 'summary_large_image',
    site: siteConfig.socialLinks.twitter?.replace('https://twitter.com/', '@') ?? '@propertyhub',
    images: [{ url: siteConfig.seo.ogImage }],
  },
  alternates: {
    canonical: '/',
  },
};

const features = [
  {
    title: 'Property Management',
    desc: 'Beautiful galleries with drag-and-drop uploads, smart filtering, and bulk operations.',
    icon: Building2,
  },
  {
    title: 'Lead CRM',
    desc: 'Track inquiries, nurture leads, and convert prospects with automated follow-ups.',
    icon: MessageSquare,
  },
  {
    title: 'Advanced Analytics',
    desc: 'Insights on views, inquiries, and listing price trends calculated from your inventory.',
    icon: BarChart3,
  },
  {
    title: 'Virtual Tours',
    desc: 'Showcase properties with immersive 360° virtual tours and video walkthroughs.',
    icon: Video,
  },
  {
    title: 'Online Booking',
    desc: 'Enable clients to schedule viewings directly with integrated calendar sync.',
    icon: Calendar,
  },
  {
    title: 'Document Management',
    desc: 'Secure storage for agreements, floor plans, and property documents with e-sign.',
    icon: FileText,
  },
  {
    title: 'Recommendations',
    desc: 'Transparent property matching ranked by your saved properties, views, inquiries and searches.',
    icon: Bot,
  },
  {
    title: 'Agency Management',
    desc: 'Isolated data for each agency with customizable branding and domain support.',
    icon: Lock,
  },
];

const testimonials = [
  {
    name: 'Sarah Johnson',
    location: 'Premium Location',
    quote: 'The buying process was smooth from start to finish. Excellent communication throughout.',
    rating: 5,
  },
  {
    name: 'Michael Chen',
    location: 'Luxury District',
    quote: 'We found our dream home faster than expected. The platform made everything seamless.',
    rating: 5,
  },
  {
    name: 'Emma Rodriguez',
    location: 'Executive Area',
    quote: 'Outstanding customer service and transparent communication. Highly recommended.',
    rating: 5,
  },
];

const faqs = [
  {
    q: 'How do I list a property?',
    a: 'Sign up for a 14-day free trial, create your agency profile, and start adding listings immediately with our intuitive dashboard.',
  },
  {
    q: 'Can I save favorite properties?',
    a: 'Yes, create an account to save properties to your favorites and receive notification alerts.',
  },
  {
    q: 'How do I schedule a viewing?',
    a: 'Use the inquiry form on any property page to request a viewing at your convenience.',
  },
  {
    q: 'How secure is my information?',
    a: 'All data is encrypted and stored securely. We never share your information without consent.',
  },
  {
    q: 'Can agencies manage multiple agents?',
    a: 'Yes, our platform supports multi-agent teams with role-based access control.',
  },
  {
    q: 'How does the inquiry process work?',
    a: 'Inquiries are routed directly to agents. You can track responses and manage conversations in the dashboard.',
  },
];

interface PageProps {
  searchParams: Promise<ListingFilters & { page?: string }>;
}

export default async function MarketingPage({ searchParams }: PageProps) {
   const params = await searchParams;
   const page = Math.max(1, Number(params.page) || 1);
   const filters: ListingFilters = {
      location: params.location,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      bedrooms: params.bedrooms,
      featured: params.featured,
   };

   // Fetch listings with ISR - revalidate every 60 seconds for fresh data
   const { data: listings, totalPages, totalRecords } = await getListings(filters, undefined, page, 12);

   return (
      <>
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(getOrganizationSchema(getSiteUrl())) }}
        />

          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFAQSchema(faqs.map(f => ({ question: f.q, answer: f.a })))) }}
          />

        <HeroSection />

        {/* Features Section */}
        <section id="features" className="bg-surface py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <p className="section-eyebrow">All Features Included</p>
              <h2 className="text-section text-text-primary sm:text-5xl">
                Everything You Need to Scale
              </h2>
              <p className="mt-6 text-lg text-text-secondary">
                A complete toolkit for real estate professionals to manage listings, leads, and clients.
              </p>
            </div>

<div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
               {features.map((feature) => (
                 <div
                   key={feature.title}
                   className="card-premium flex flex-col items-center p-8 text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
                 >
                   <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-accent shadow-lg">
                     <feature.icon size={28} className="text-primary-dark" />
                   </div>
                   <h3 className="mt-5 text-card font-bold text-text-primary">{feature.title}</h3>
                   <p className="mt-3 text-sm leading-relaxed text-text-secondary">{feature.desc}</p>
                 </div>
               ))}
             </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="bg-surface-elevated py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <p className="section-eyebrow">Client Stories</p>
              <h2 className="text-section text-text-primary sm:text-5xl">
                What Our Clients Say
              </h2>
              <p className="mt-6 text-lg text-text-secondary">
                Real stories from clients who found their dream property with us.
              </p>
            </div>

<div className="mt-16 grid gap-8 md:grid-cols-3">
               {testimonials.map((t, index) => (
                 <div
                   key={t.name}
                   className="card-premium flex flex-col p-8 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl"
                 >
                   <div className="mb-4 flex">
                     {Array.from({ length: 5 }).map((_, j) => (
                       <svg
                         key={j}
                         className={`w-5 h-5 ${j < t.rating ? 'text-accent' : 'text-border-default'}`}
                         fill="currentColor"
                         viewBox="0 0 20 20"
                       >
                         <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.069-3.292a1 1 0 00-.364-1.118L2.78 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                       </svg>
                     ))}
                   </div>
                   <p className="relative pl-4 text-text-secondary italic leading-relaxed">
                     <span className="absolute -left-2 -top-2 text-5xl text-accent/20">"</span>
                     <span className="relative">{t.quote}</span>
                   </p>
                   <div className="mt-6 flex items-center gap-4">
                     <div className="relative">
                       <img
                         src={`/images/about-${(index % 2) + 1}.jpg`}
                         alt={t.name}
                         className="h-12 w-12 rounded-full object-cover ring-2 ring-accent/20"
                       />
                       <svg className="absolute -bottom-1 -right-1 h-4 w-4 text-success" fill="currentColor" viewBox="0 0 20 20">
                         <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                       </svg>
                     </div>
                     <div>
                       <p className="font-semibold text-text-primary">{t.name}</p>
                       <p className="text-sm text-text-secondary/70">{t.location}</p>
                     </div>
                   </div>
                 </div>
               ))}
             </div>
          </div>
        </section>

        {/* Listings Section */}
        <section id="listings" className="py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <p className="section-eyebrow">Available Now</p>
              <h2 className="text-section text-text-primary sm:text-5xl">
                Featured Properties
              </h2>
              <p className="mt-6 text-lg text-text-secondary">
                Browse our curated selection of premium properties in prime locations worldwide.
              </p>
            </div>

            <p className="mt-10 text-center text-sm text-text-secondary">
              Use the search controls in the hero to refine these properties.
            </p>

            {listings.length === 0 ? (
              <div className="mt-12">
                <EmptyState
                  icon="search"
                  title="No properties found"
                  description="Try adjusting your search filters or browse all available listings."
                  action={{
                    label: "Clear Filters",
                    href: "/#listings",
                  }}
                />
              </div>
            ) : (
              <>
                <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {listings.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>

                <ListingPagination
                  page={page}
                  totalPages={totalPages}
                  totalRecords={totalRecords}
                  pageSize={12}
                />
              </>
            )}
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="bg-surface py-24">
          <div className="mx-auto max-w-4xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <p className="section-eyebrow">Questions</p>
              <h2 className="text-section text-text-primary sm:text-5xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-6 text-lg text-text-secondary">
                Everything you need to know about our platform and services.
              </p>
            </div>

<div className="mt-16 space-y-4">
               {faqs.map((item) => (
                 <FAQItem key={item.q} item={item} />
               ))}
             </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="bg-surface-elevated py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <p className="section-eyebrow">Simple Pricing</p>
              <h2 className="text-section text-text-primary sm:text-5xl">
                Choose Your Plan
              </h2>
              <p className="mt-6 text-lg text-text-secondary">
                All plans include a 14-day free trial. No credit card required. Scale as you grow.
              </p>
            </div>

<div className="mt-16 grid gap-8 md:grid-cols-3">
               {Object.entries(PRICING_TIERS).map(([key, tier]) => (
                 <PricingCard key={key} planKey={key} tier={tier} />
               ))}
             </div>
          </div>
        </section>

        {/* Trust Section */}
        <section className="border-t border-border bg-surface-card py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="text-center">
              <p className="section-eyebrow">Trusted By</p>
              <h2 className="text-2xl font-bold text-text-primary mb-8">Industry Leaders</h2>
            </div>

<div className="mt-16 flex flex-wrap items-center justify-center gap-12 opacity-60">
               {['Forbes', 'BBC', 'CNN', 'Reuters', 'WSJ'].map((logo) => (
                 <div
                   key={logo}
                   className="text-2xl font-bold text-text-secondary"
                 >
                   {logo}
                 </div>
               ))}
             </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary to-primary-dark py-24">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-white blur-3xl" />
            <div className="absolute -right-40 -bottom-40 h-80 w-80 rounded-full bg-accent blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
            <h2 className="text-section text-white sm:text-5xl">
              Ready to Find Your Perfect Property?
            </h2>
            <p className="mt-6 text-lg text-white/80">
              Join thousands of satisfied clients who found their ideal property through our platform.
            </p>
            <div className="mt-10">
              <Link href="/onboarding">
                <span className={buttonVariants({ variant: 'premium', size: 'lg' })}>
                  Start Your Free Trial
                  <ArrowRight size={18} />
                </span>
              </Link>
            </div>
          </div>
        </section>
      </>
    );
}
