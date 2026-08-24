import { Suspense } from 'react';
import { EmptyState } from '@/components/EmptyState';
import ListingCard from '@/components/ListingCard';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { getCurrentUser } from '@/lib/auth/authorize';
import type { AiRecommendation, UserWithRole } from '@/lib/types';
import { getListings } from '@/lib/listings';
import { getRecommendationsForUser } from '@/lib/recommendations-loader';

export const dynamic = 'force-dynamic';

const RECOMMENDATION_SKELETON_COUNT = 6;

function RecommendationsSkeleton() {
  return (
    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: RECOMMENDATION_SKELETON_COUNT }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

function RecommendationReasons({ rec }: { rec: AiRecommendation }) {
  const explanation = rec.explanation;
  const positive = explanation && explanation.positiveReasons.length ? explanation.positiveReasons : rec.reasons;
  const negative = explanation?.negativeReasons ?? [];

  if (!positive.length && !negative.length) return null;

  return (
    <section className="ml-1 space-y-1" aria-label="Why this matches">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Why this matches
      </h3>
      {positive.length > 0 && (
        <ul className="list-disc pl-5 text-sm text-muted-foreground">
          {positive.slice(0, 4).map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
      {negative.length > 0 && (
        <ul className="list-[square] pl-5 text-sm text-muted-foreground/70">
          {negative.slice(0, 3).map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RecommendationCard({ rec }: { rec: AiRecommendation }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <ListingCard listing={rec.listing} />
        <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary-dark">
          {rec.match_score}% match
        </span>
      </div>
      <RecommendationReasons rec={rec} />
    </div>
  );
}

async function RecommendationsContent({ user }: { user: UserWithRole | null }) {
  let recommendations: Awaited<ReturnType<typeof getRecommendationsForUser>>['recommendations'] = [];
  let usedSignals = false;

  if (user) {
    try {
      const result = await getRecommendationsForUser(user.id, user.agency_id ?? '');
      recommendations = result.recommendations;
      usedSignals = result.usedSignals;
    } catch {
      recommendations = [];
    }
  }

  // Fallback to real featured inventory when no personalized recommendations exist.
  if (recommendations.length === 0) {
    const { data: listings } = await getListings({ featured: true }, undefined, 1, 6);
    return (
      <div className="mx-auto mt-8 max-w-2xl text-center">
        <p className="mt-4 text-lg text-muted-foreground">
          {user
            ? 'Save properties, view listings, or create a saved search to personalize recommendations. In the meantime, here are featured properties from the live inventory.'
            : 'Sign in and save properties or create saved searches to receive personalized recommendations. Here are featured properties from the live inventory.'}
        </p>
        {listings.length > 0 ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card">
            <EmptyState
              icon="search"
              title="No properties available"
              description="There are no listings to recommend right now."
              action={{ label: 'Browse properties', href: '/#listings' }}
            />
          </section>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto mt-8 max-w-2xl text-center">
        <p className="mt-4 text-lg text-muted-foreground">
          Ranked by a transparent rules-based engine using your saved properties, recently viewed listings, inquiries and saved searches.
          {!usedSignals && ' Limited signals were available, so scores reflect general listing quality.'}
        </p>
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations.map((rec) => (
          <RecommendationCard key={rec.listing_id} rec={rec} />
        ))}
      </div>
    </>
  );
}

export default async function RecommendationsPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          Property Recommendations
        </h1>
      </div>
      <Suspense fallback={<RecommendationsSkeleton />}>
        <RecommendationsContent user={user} />
      </Suspense>
    </div>
  );
}
