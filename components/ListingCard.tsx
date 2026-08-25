'use client';

import Link from 'next/link';
import { useState, useCallback, useMemo, memo } from 'react';
import { type Listing } from '@/lib/types';
import { formatPrice, PLACEHOLDER_IMAGE } from '@/lib/utils';
import { ImageWithFallback } from '@/components/ImageWithFallback';
import { Heart, BadgeCheck, Star, Bed, Bath, Square, ChevronLeft, ChevronRight, TrendingUp, GraduationCap, Train, Video, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';

interface ListingCardProps {
  listing: Listing;
  onFavoriteToggle?: (listingId: string, isFavorited: boolean) => void;
}

// Memoized formatMortgage - avoids recalculation on every render
const formatMortgage = (price: number): string => {
  const monthly = Math.round((price * 0.005) / 12);
  return `$${monthly.toLocaleString()}/mo est.`;
};

// Memoized helper to compute listing display flags
const useListingFlags = (listing: Listing) => {
  return useMemo(() => {
    const isSold = listing.status === 'sold';
    const hasMultipleImages = listing.image_urls.length > 1;
    const isNewListing = new Date(listing.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const priceChanged = listing.previous_price != null && listing.previous_price !== listing.price;
    const priceChangeDirection = listing.previous_price != null && listing.price > listing.previous_price ? 'up' : 'down';

    return { isSold, hasMultipleImages, isNewListing, priceChanged, priceChangeDirection };
  }, [listing.status, listing.image_urls.length, listing.created_at, listing.previous_price, listing.price]);
};

const ListingCard = ({ listing, onFavoriteToggle }: ListingCardProps) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const { isSold, hasMultipleImages, isNewListing, priceChanged, priceChangeDirection } = useListingFlags(listing);

  const handlePrevImage = useCallback(() => {
    setCurrentImageIndex((prev) => (prev === 0 ? listing.image_urls.length - 1 : prev - 1));
  }, [listing.image_urls.length]);

  const handleNextImage = useCallback(() => {
    setCurrentImageIndex((prev) => (prev === listing.image_urls.length - 1 ? 0 : prev + 1));
  }, [listing.image_urls.length]);

  const handleFavoriteClick = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    const nextValue = !isFavorited;
    setIsFavorited(nextValue);
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 1000);
    try {
      const response = await fetch('/api/admin/saved-properties', {
        method: nextValue ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listing.id }),
      });
      if (response.status === 401) {
        setIsFavorited(!nextValue);
        toast.error('Sign in to save properties');
        return;
      }
      if (!response.ok) throw new Error('Unable to update saved property');
      onFavoriteToggle?.(listing.id, nextValue);
    } catch {
      setIsFavorited(!nextValue);
      toast.error('Unable to update saved property');
    }
  }, [isFavorited, listing.id, onFavoriteToggle]);

  return (
    <motion.article
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="group card-premium overflow-hidden"
    >
      <Link href={`/listings/${listing.id}`} className="block">
        <div className="relative aspect-[3/2] overflow-hidden">
          <motion.div
            key={currentImageIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <ImageWithFallback
              src={listing.image_urls[currentImageIndex] || PLACEHOLDER_IMAGE}
              alt={listing.title}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            />
          </motion.div>

          <div className="absolute inset-0 bg-gradient-to-t from-surface/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {hasMultipleImages && (
            <>
              <motion.button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handlePrevImage();
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-primary backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                aria-label="Previous image"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <ChevronLeft size={18} />
              </motion.button>
              <motion.button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleNextImage();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-primary backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                aria-label="Next image"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <ChevronRight size={18} />
              </motion.button>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                {listing.image_urls.map((_, i) => (
                  <motion.button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setCurrentImageIndex(i);
                    }}
                    className={`h-1.5 w-6 rounded-full transition-all ${
                      i === currentImageIndex ? 'bg-white w-8' : 'bg-white/50 hover:bg-white/70'
                    }`}
                    aria-label={`View image ${i + 1}`}
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                  />
                ))}
              </div>
            </>
          )}

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute left-3 top-3 flex flex-col gap-2"
          >
            {listing.verified && !isSold && (
              <Badge variant="verified" size="xs" className="shadow-md">
                <BadgeCheck size={12} fill="currentColor" />
                Verified
              </Badge>
            )}
            {listing.premium && !isSold && (
              <Badge variant="premium" size="xs" className="shadow-md">
                <Star size={12} fill="currentColor" />
                Premium
              </Badge>
            )}
            {isNewListing && !isSold && (
              <Badge variant="new" size="xs" className="shadow-md">
                New
              </Badge>
            )}
            {listing.virtual_tour_url && !isSold && (
              <Badge variant="info" size="xs" className="shadow-md">
                <Video size={12} />
                Virtual Tour
              </Badge>
            )}
          </motion.div>

          {isSold && (
            <Badge variant="sold" size="md" className="absolute left-4 top-4 shadow-md">
              Sold
            </Badge>
          )}

          <motion.button
            type="button"
            onClick={handleFavoriteClick}
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-90 sm:opacity-0 backdrop-blur-sm transition-all hover:bg-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:group-hover:opacity-100 shadow-md"
            aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
            aria-pressed={isFavorited}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <motion.div
              animate={isAnimating ? { scale: 1.3 } : { scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Heart
                size={18}
                fill={isFavorited ? 'currentColor' : 'none'}
                className={isAnimating || isFavorited ? 'text-red-500 fill-red-500' : 'text-slate-700 hover:text-red-500'}
              />
            </motion.div>
          </motion.button>

          {listing.energy_rating && !isSold && (
            <div className="absolute right-3 bottom-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md">
              <span className="text-xs font-bold text-slate-800">{listing.energy_rating}</span>
            </div>
          )}
        </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-md border border-cyan-500/20">
                {listing.location}
              </span>
              {listing.verified && (
                <div className="flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-500">
                  <BadgeCheck size={14} className="text-emerald-500" />
                  <span>AUTHENTICATED</span>
                </div>
              )}
            </div>

            <h3 className="mt-2.5 text-base sm:text-lg font-bold text-text-primary group-hover:text-cyan-500 dark:group-hover:text-cyan-300 transition-colors line-clamp-1">
              {listing.title}
            </h3>

            <div className="mt-3.5 flex items-center gap-4 text-xs font-mono text-text-secondary">
              {listing.bedrooms != null && (
                <span className="flex items-center gap-1.5 bg-surface-hover px-2 py-1 rounded-md border border-border-default">
                  <Bed size={14} className="text-cyan-500" />
                  <span>{listing.bedrooms} Beds</span>
                </span>
              )}
              {listing.bathrooms != null && (
                <span className="flex items-center gap-1.5 bg-surface-hover px-2 py-1 rounded-md border border-border-default">
                  <Bath size={14} className="text-cyan-500" />
                  <span>{listing.bathrooms} Baths</span>
                </span>
              )}
              {listing.area_sqft != null && (
                <span className="flex items-center gap-1.5 bg-surface-hover px-2 py-1 rounded-md border border-border-default">
                  <Square size={14} className="text-amber-500" />
                  <span>{listing.area_sqft.toLocaleString('en-US')} sqft</span>
                </span>
              )}
            </div>

            {listing.property_score != null && !isSold && (
              <div className="mt-3.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-surface-hover rounded-full overflow-hidden border border-border-default">
                  <motion.div
                    className="h-full bg-gradient-to-r from-cyan-400 via-teal-400 to-amber-400"
                    style={{ width: `${listing.property_score}%` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${listing.property_score}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                <span className="text-[11px] font-mono font-bold text-text-secondary">{listing.property_score}/100 INDEX</span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {listing.nearby_schools_count != null && listing.nearby_schools_count > 0 && (
                <span className="flex items-center gap-1 text-[11px] font-mono text-text-secondary">
                  <GraduationCap size={13} className="text-cyan-500" />
                  {listing.nearby_schools_count} Academic Zone{listing.nearby_schools_count !== 1 ? 's' : ''}
                </span>
              )}
              {listing.distance_to_metro != null && (
                <span className="flex items-center gap-1 text-[11px] font-mono text-text-secondary">
                  <Train size={13} className="text-emerald-500" />
                  {listing.distance_to_metro} km Transit Node
                </span>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border-default/80 pt-4">
              <div>
                <span className="text-xl font-extrabold text-amber-500 dark:text-amber-400 font-mono tracking-tight">
                  {formatPrice(listing.price)}
                </span>
                {priceChanged && listing.previous_price && (
                  <span className="flex items-center gap-1 text-xs text-text-secondary mt-0.5 font-mono">
                    <TrendingUp size={13} className={priceChangeDirection === 'up' ? 'text-red-500' : 'text-emerald-500'} />
                    prev {formatPrice(listing.previous_price)}
                  </span>
                )}
                <span className="block text-[11px] font-mono text-text-tertiary mt-0.5">{formatMortgage(listing.price)}</span>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Explore HUD →
              </span>
            </div>

            {listing.agent_availability && !isSold && (
              <div className="mt-3.5 pt-3 border-t border-border-default/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {listing.agent_avatar && (
                      <ImageWithFallback
                        src={listing.agent_avatar}
                        alt={listing.agent_name || 'Agent'}
                        width={28}
                        height={28}
                        className="rounded-full ring-1 ring-cyan-500/30"
                      />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-text-primary">{listing.agent_name || 'Verified Broker'}</p>
                      <span
                        className={`text-[10px] font-mono capitalize ${
                          listing.agent_availability === 'available'
                            ? 'text-emerald-500 font-bold'
                            : listing.agent_availability === 'by_appointment'
                              ? 'text-amber-500 font-bold'
                              : 'text-text-tertiary'
                        }`}
                      >
                        {listing.agent_availability}
                      </span>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    onClick={(e) => e.preventDefault()}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-hover text-cyan-500 hover:bg-cyan-500 hover:text-black border border-border-default transition-colors"
                    aria-label="Contact agent"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Phone size={14} />
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
      </Link>
    </motion.article>
  );
};

// Memoize the component to prevent unnecessary re-renders when parent re-renders
// with the same props. Uses custom comparison for the listing object.
export default memo(
   ListingCard,
   (prevProps, nextProps) => {
     if (prevProps.listing.id !== nextProps.listing.id) return false;
     if (prevProps.listing.price !== nextProps.listing.price) return false;
     if (prevProps.listing.status !== nextProps.listing.status) return false;
     if (prevProps.listing.image_urls.length !== nextProps.listing.image_urls.length) return false;
     if (prevProps.listing.title !== nextProps.listing.title) return false;
     if (prevProps.listing.location !== nextProps.listing.location) return false;
     if (prevProps.onFavoriteToggle !== nextProps.onFavoriteToggle) return false;
     return true;
   }
);
