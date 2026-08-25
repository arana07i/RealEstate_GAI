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
        <section id="features" className="relative bg-surface py-28 border-t border-border-default/40 overflow-hidden">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-600 dark:text-cyan-400 border border-cyan-500/25 mb-3 font-mono">
                <Bot size={13} />
                Autonomous Feature Suite
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight">
                Engineering the <span className="bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent">Future of Real Estate</span>
              </h2>
              <p className="mt-4 text-base sm:text-lg text-text-secondary leading-relaxed max-w-2xl mx-auto">
                Next-generation algorithmic valuation, smart contract settlement, and multi-tenant brokerage orchestration.
              </p>
            </div>

            <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="card-premium flex flex-col p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/40 hover:shadow-xl group"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-hover border border-border-default group-hover:border-cyan-500/40 group-hover:bg-cyan-500/10 transition-colors">
                    <feature.icon size={22} className="text-accent group-hover:text-cyan-400 transition-colors" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-text-primary tracking-tight">{feature.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-text-secondary font-normal">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="relative bg-surface-card py-28 border-t border-border-default/40">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-amber-500 border border-amber-500/25 mb-3 font-mono">
                Verified Investor Feedback
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight">
                Client Success Stories
              </h2>
              <p className="mt-4 text-base sm:text-lg text-text-secondary leading-relaxed">
                Institutional funds and private purchasers closing on high-yield real estate.
              </p>
            </div>

            <div className="mt-16 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <div
                  key={t.name}
                  className="card-premium flex flex-col justify-between p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-amber-500/30"
                >
                  <div>
                    <div className="mb-4 flex gap-1">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <svg
                          key={j}
                          className={`w-4 h-4 ${j < t.rating ? 'text-amber-400 fill-amber-400' : 'text-border-default'}`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.069-3.292a1 1 0 00-.364-1.118L2.78 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <p className="text-sm text-text-secondary italic leading-relaxed">
                      "{t.quote}"
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-3 pt-4 border-t border-border-default">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-amber-400 to-cyan-400 p-[1.5px] flex-shrink-0">
                      <div className="h-full w-full rounded-full bg-surface flex items-center justify-center font-bold text-xs text-text-primary">
                        {t.name.charAt(0)}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-text-primary">{t.name}</p>
                      <p className="text-xs text-text-tertiary font-mono">{t.location}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Listings Section */}
        <section id="listings" className="py-28 border-t border-border-default/40">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-500 border border-emerald-500/25 mb-3 font-mono">
                Active Quantum Inventory
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight">
                Featured Properties
              </h2>
              <p className="mt-4 text-base sm:text-lg text-text-secondary leading-relaxed">
                Browse our curated selection of ultra-luxury residences with verified title deeds and LiDAR scans.
              </p>
            </div>

            {listings.length === 0 ? (
              <div className="mt-12">
                <EmptyState
                  icon="search"
                  title="No properties found matching criteria"
                  description="Try adjusting your search parameters or explore the full property catalog."
                  action={{
                    label: "Reset Search Matrix",
                    href: "/#listings",
                  }}
                />
              </div>
            ) : (
              <>
                <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
        <section id="faq" className="bg-surface-card py-28 border-t border-border-default/40">
          <div className="mx-auto max-w-4xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-600 dark:text-cyan-400 border border-cyan-500/25 mb-3 font-mono">
                Knowledge Base
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight">
                Frequently Asked Questions
              </h2>
              <p className="mt-4 text-base sm:text-lg text-text-secondary leading-relaxed">
                Everything you need to know about the neural property platform and tokenized transactions.
              </p>
            </div>

            <div className="mt-14 space-y-4">
              {faqs.map((item) => (
                <FAQItem key={item.q} item={item} />
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="bg-surface py-28 border-t border-border-default/40">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-amber-500 border border-amber-500/25 mb-3 font-mono">
                Agency & Brokerage Licenses
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight">
                Transparent Pricing Architecture
              </h2>
              <p className="mt-4 text-base sm:text-lg text-text-secondary leading-relaxed">
                Deploy automated brokerage tooling with zero lock-in contracts.
              </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {Object.entries(PRICING_TIERS).map(([key, tier]) => (
                <PricingCard key={key} planKey={key} tier={tier} />
              ))}
            </div>
          </div>
        </section>

        {/* Trust Section */}
        <section className="border-t border-border-default/40 bg-surface-card py-16">
          <div className="mx-auto max-w-7xl px-6 text-center">
            <p className="text-xs font-mono uppercase tracking-widest text-text-tertiary mb-8 font-bold">
              Integrated & Backed By Industry Pioneers
            </p>

            <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-70">
              {['Forbes Global', 'Bloomberg RE', 'Reuters Terminal', 'Wall Street Matrix', 'TechCrunch Disrupt'].map((logo) => (
                <div
                  key={logo}
                  className="text-sm sm:text-base font-bold font-mono tracking-wider text-text-secondary hover:text-cyan-400 transition-colors"
                >
                  {logo}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-surface-card via-surface-hover to-surface py-28 border-t border-border-default/40">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[350px] w-[600px] rounded-full bg-gradient-to-tr from-cyan-500/10 to-amber-500/10 blur-[100px]" />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
            <h2 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight">
              Ready to Accelerate Your Real Estate Portfolio?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-text-secondary max-w-xl mx-auto">
              Join leading brokers, institutional funds, and private investors on the next-gen property matrix.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/onboarding" className="btn btn-primary px-8 py-3.5 text-sm uppercase tracking-wider">
                Start 14-Day Free Trial
                <ArrowRight size={16} />
              </Link>
              <Link href="/#listings" className="btn btn-secondary px-8 py-3.5 text-sm uppercase tracking-wider">
                Explore Property Catalog
              </Link>
            </div>
          </div>
        </section>
      </>
    );
}
