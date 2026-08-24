import { EmptyState } from '@/components/EmptyState';
import ListingCard from '@/components/ListingCard';
import { getCurrentUser } from '@/lib/auth/authorize';
import { logger } from '@/lib/logger';
import type { Listing } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function FavoritesPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">Saved Properties</h1>
          <p className="mt-4 text-base sm:text-lg text-text-secondary">Sign in to view the properties you have saved.</p>
        </div>
        <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card">
          <EmptyState icon="search" title="Sign in to view saved properties" description="Saved properties are tied to your account." action={{ label: 'Sign in', href: '/auth/login' }} />
        </section>
      </div>
    );
  }

  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('saved_properties')
    .select('listing:listings(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    logger.error('Failed to load saved properties', { message: error.message });
  }

  const listings: Listing[] = (data ?? [])
    .map((row) => (row as { listing?: Listing | Listing[] }).listing)
    .filter((l): l is Listing => Boolean(l) && !Array.isArray(l));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">Saved Properties</h1>
        <p className="mt-4 text-base sm:text-lg text-text-secondary">Properties you have saved from the live inventory.</p>
      </div>

      {listings.length === 0 ? (
        <section className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card">
          <EmptyState icon="search" title="No saved properties yet" description="Browse listings and save the ones you like." action={{ label: 'Browse properties', href: '/#listings' }} />
        </section>
      ) : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
