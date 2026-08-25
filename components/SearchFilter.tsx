'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useTransition, useState, useEffect, useMemo } from 'react';
import { Search, MapPin, DollarSign, Bed, X, Clock, Filter, Sparkles, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';

interface SavedSearch {
  id: number;
  location: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  timestamp: string;
}

const GENERIC_LOCATIONS = [
  'All Locations',
  'Downtown District',
  'Waterfront Bay',
  'City Center Hub',
  'Financial Core',
  'Silicon Hills',
  'Suburban Heights',
  'Coastal Vista',
  'Historic Quarter',
] as const;

const POPULAR_SEARCHES = ['Downtown District', 'Waterfront Bay', 'Silicon Hills', 'Financial Core'];

export function SearchFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState(searchParams?.get('location') ?? '');
  const [minPriceQuery, setMinPriceQuery] = useState(searchParams?.get('minPrice') ?? '');
  const [maxPriceQuery, setMaxPriceQuery] = useState(searchParams?.get('maxPrice') ?? '');
  const [bedroomsQuery, setBedroomsQuery] = useState(searchParams?.get('bedrooms') ?? '');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const location = searchParams?.get('location') ?? '';
  const minPrice = searchParams?.get('minPrice') ?? '';
  const maxPrice = searchParams?.get('maxPrice') ?? '';
  const bedrooms = searchParams?.get('bedrooms') ?? '';

  const locationSuggestions = useMemo(() => {
    if (!locationQuery) return GENERIC_LOCATIONS.filter(l => l !== 'All Locations').slice(0, 5);
    return GENERIC_LOCATIONS.filter(l => 
      l.toLowerCase().includes(locationQuery.toLowerCase()) && l !== 'All Locations'
    ).slice(0, 5);
  }, [locationQuery]);

  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('savedSearches');
      if (stored) {
        setSavedSearches(JSON.parse(stored));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveSearch = useCallback((searchData: { location: string; minPrice: string; maxPrice: string; bedrooms: string }) => {
    if (typeof window === 'undefined') return;
    const newSearch = { ...searchData, id: Date.now(), timestamp: new Date().toISOString() };
    const updated = [newSearch, ...savedSearches.filter((s: SavedSearch) => s.location !== searchData.location).slice(0, 4)];
    setSavedSearches(updated);
    try {
      localStorage.setItem('savedSearches', JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  }, [savedSearches]);

  const updateFilters = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      Object.entries(updates).forEach(([key, value]) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
      startTransition(() => {
        router.push(`/?${params.toString()}#listings`, { scroll: false });
      });
    },
    [router, searchParams]
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const updates = {
      location: (form.get('location') as string) || '',
      minPrice: (form.get('minPrice') as string) || '',
      maxPrice: (form.get('maxPrice') as string) || '',
      bedrooms: (form.get('bedrooms') as string) || '',
    };
    saveSearch(updates);
    updateFilters(updates);
    setIsMobileOpen(false);
  };

  const clearFilters = () => {
    setLocationQuery('');
    setMinPriceQuery('');
    setMaxPriceQuery('');
    setBedroomsQuery('');
    startTransition(() => {
      router.push('/#listings', { scroll: false });
    });
  };

  const applySavedSearch = (search: SavedSearch) => {
    setLocationQuery(search.location);
    setMinPriceQuery(search.minPrice);
    setMaxPriceQuery(search.maxPrice);
    setBedroomsQuery(search.bedrooms);
    updateFilters({
      location: search.location,
      minPrice: search.minPrice,
      maxPrice: search.maxPrice,
      bedrooms: search.bedrooms,
    });
    setIsMobileOpen(false);
  };

  const hasFilters = location || minPrice || maxPrice || bedrooms;

  useEffect(() => {
    setLocationQuery(location);
    setMinPriceQuery(minPrice);
    setMaxPriceQuery(maxPrice);
    setBedroomsQuery(bedrooms);
  }, [location, minPrice, maxPrice, bedrooms]);

  return (
    <div className="relative rounded-3xl p-4 sm:p-6 lg:p-7 glass-cyber shadow-2xl border border-white/10 dark:border-cyan-500/20 backdrop-blur-xl">
      {/* Mobile Toggle Bar */}
      <div className="lg:hidden flex items-center justify-between gap-3 mb-3">
        <span className="text-xs font-mono font-bold uppercase tracking-widest text-accent flex items-center gap-1.5">
          <SlidersHorizontal size={14} /> Search Matrix
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="text-xs"
        >
          <Filter size={14} />
          {isMobileOpen ? 'Collapse HUD' : 'Expand Matrix'}
        </Button>
      </div>

      {/* Saved Searches / Telemetry */}
      <AnimatePresence>
        {savedSearches.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 pb-3 border-b border-border-default/60"
          >
            <p className="text-[11px] font-mono uppercase tracking-widest text-text-tertiary mb-2 flex items-center gap-1.5 font-bold">
              <Clock size={11} className="text-cyan-400" />
              Recent Quantum Queries
            </p>
            <div className="flex flex-wrap gap-2">
              {savedSearches.map((search: SavedSearch) => (
                <button
                  key={search.id}
                  type="button"
                  onClick={() => applySavedSearch(search)}
                  className="text-xs px-3 py-1 rounded-lg bg-surface-hover text-text-primary hover:text-cyan-400 hover:border-cyan-500/40 border border-border-default transition-all flex items-center gap-1.5"
                >
                  <span>{search.location || 'All Nodes'}</span>
                  {search.bedrooms && <span className="text-[10px] text-text-tertiary">({search.bedrooms}B)</span>}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form
        onSubmit={handleSubmit}
        className={`${isMobileOpen ? 'grid' : 'hidden lg:grid'} gap-4 sm:grid-cols-2 lg:grid-cols-5`}
        aria-label="Search and filter properties"
      >
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor="location" className="block text-[11px] font-mono uppercase tracking-wider text-text-tertiary mb-1.5 font-bold">
            Location Node
          </label>
          <div className="relative">
            <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-500 dark:text-cyan-400 pointer-events-none" />
            <input
              id="location"
              name="location"
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder="Search district or zip..."
              className="input pl-10 rounded-xl focus-visible:ring-2 focus-visible:ring-cyan-400/50 text-sm font-medium"
              autoComplete="off"
            />
          </div>

          <AnimatePresence>
            {showSuggestions && locationSuggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-40 mt-2 w-full rounded-xl bg-surface-card text-text-primary shadow-2xl border border-border-default max-h-60 overflow-y-auto backdrop-blur-xl"
              >
                {locationSuggestions.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setLocationQuery(loc);
                      setShowSuggestions(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-text-primary hover:bg-surface-hover hover:text-cyan-400 transition-colors first:rounded-t-xl last:rounded-b-xl flex items-center justify-between"
                  >
                    <span>{loc}</span>
                    <span className="text-[10px] text-text-tertiary font-mono">NODE</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div>
          <label htmlFor="minPrice" className="block text-[11px] font-mono uppercase tracking-wider text-text-tertiary mb-1.5 font-bold">
            Min Capital ($)
          </label>
          <div className="relative">
            <DollarSign size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-500 pointer-events-none" />
            <input
              id="minPrice"
              name="minPrice"
              type="number"
              min="0"
              step="10000"
              value={minPriceQuery}
              onChange={(e) => setMinPriceQuery(e.target.value)}
              placeholder="500,000"
              className="input pl-10 rounded-xl focus-visible:ring-2 focus-visible:ring-amber-400/50 text-sm font-medium"
            />
          </div>
        </div>

        <div>
          <label htmlFor="maxPrice" className="block text-[11px] font-mono uppercase tracking-wider text-text-tertiary mb-1.5 font-bold">
            Max Capital ($)
          </label>
          <div className="relative">
            <DollarSign size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-500 pointer-events-none" />
            <input
              id="maxPrice"
              name="maxPrice"
              type="number"
              min="0"
              step="10000"
              value={maxPriceQuery}
              onChange={(e) => setMaxPriceQuery(e.target.value)}
              placeholder="5,000,000"
              className="input pl-10 rounded-xl focus-visible:ring-2 focus-visible:ring-amber-400/50 text-sm font-medium"
            />
          </div>
        </div>

        <div>
          <label htmlFor="bedrooms" className="block text-[11px] font-mono uppercase tracking-wider text-text-tertiary mb-1.5 font-bold">
            Spatial Config
          </label>
          <div className="relative">
            <Bed size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-500 pointer-events-none" />
            <select
              id="bedrooms"
              name="bedrooms"
              value={bedroomsQuery}
              onChange={(e) => setBedroomsQuery(e.target.value)}
              className="input pl-10 appearance-none rounded-xl focus-visible:ring-2 focus-visible:ring-cyan-400/50 text-sm font-medium"
            >
              <option value="">Any Layout</option>
              <option value="1">1+ Bedrooms</option>
              <option value="2">2+ Bedrooms</option>
              <option value="3">3+ Bedrooms</option>
              <option value="4">4+ Bedrooms</option>
              <option value="5">5+ Suites</option>
            </select>
          </div>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1 pt-2 sm:pt-0">
          <Button type="submit" variant="primary" className="flex-1 h-[42px] font-bold text-xs uppercase tracking-wider" loading={isPending}>
            <Search size={15} /> Execute Scan
          </Button>
          {hasFilters && (
            <Button type="button" variant="ghost" onClick={clearFilters} className="px-3 h-[42px] hover:bg-red-500/10 hover:text-red-400" title="Reset scan matrix">
              <X size={15} />
            </Button>
          )}
        </div>
      </form>

      {/* Popular Quick-Select Hotspots */}
      <div className="mt-4 pt-3 border-t border-border-default/60 flex flex-wrap items-center gap-2">
        <p className="text-[11px] font-mono uppercase tracking-widest text-text-tertiary mr-1 font-bold flex items-center gap-1">
          <Sparkles size={11} className="text-amber-400" />
          Rapid Scan:
        </p>
        {POPULAR_SEARCHES.map((search) => (
          <button
            key={search}
            type="button"
            onClick={() => {
              setLocationQuery(search);
              updateFilters({ location: search, minPrice: '', maxPrice: '', bedrooms: '' });
            }}
            className="text-xs px-2.5 py-1 rounded-lg bg-surface-hover text-text-secondary hover:text-cyan-400 hover:border-cyan-500/40 border border-border-default transition-all"
          >
            {search}
          </button>
        ))}
      </div>
    </div>
  );
}
