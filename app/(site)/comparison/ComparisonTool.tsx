'use client';

import { useState, useEffect, useCallback } from 'react';
import { formatPrice } from '@/lib/utils';
import { X } from 'lucide-react';

const MAX_COMPARISON = 4;
const STORAGE_KEY = 'comparisonProperties';

export interface ComparisonProperty {
  id: string;
  title: string;
  location: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number;
  image: string;
}

function loadFromStorage(): ComparisonProperty[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p: unknown): p is ComparisonProperty =>
        typeof p === 'object' &&
        p !== null &&
        typeof (p as Record<string, unknown>).id === 'string'
    );
  } catch {
    return [];
  }
}

function saveToStorage(properties: ComparisonProperty[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(properties));
}

export default function ComparisonTool({ properties }: { properties: ComparisonProperty[] }) {
  const [selectedProperties, setSelectedProperties] = useState<ComparisonProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const persistSelection = useCallback(async (next: ComparisonProperty[]) => {
    if (!isAuthenticated) {
      saveToStorage(next);
      return;
    }
    try {
      const currentIds = new Set(selectedProperties.map((p) => p.id));
      const nextIds = new Set(next.map((p) => p.id));

      for (const id of nextIds) {
        if (!currentIds.has(id)) {
          const res = await fetch('/api/admin/property-comparison', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listing_id: id }),
          });
          if (!res.ok && res.status !== 409) {
            const { error: msg } = await res.json().catch(() => ({ error: 'Failed to persist' }));
            throw new Error(msg || 'Failed to persist property');
          }
        }
      }

      for (const id of currentIds) {
        if (!nextIds.has(id)) {
          const res = await fetch('/api/admin/property-comparison', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listing_id: id }),
          });
          if (!res.ok) {
            const { error: msg } = await res.json().catch(() => ({ error: 'Failed to remove' }));
            throw new Error(msg || 'Failed to remove property');
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync comparison');
    }
  }, [isAuthenticated, selectedProperties]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/admin/property-comparison');
        if (res.ok) {
          const data = await res.json();
          const mapped: ComparisonProperty[] = (data.properties ?? [])
            .map((row: { listing?: ComparisonProperty | ComparisonProperty[] }) => (row as { listing?: ComparisonProperty }).listing)
            .filter((l: unknown): l is ComparisonProperty => Boolean(l) && !Array.isArray(l));
          if (!cancelled) {
            setSelectedProperties(mapped);
            setIsAuthenticated(true);
          }
        } else if (res.status === 401) {
          const local = loadFromStorage();
          const valid = local.filter((p) => properties.some((lp) => lp.id === p.id));
          if (!cancelled) {
            setSelectedProperties(valid.slice(0, MAX_COMPARISON));
            setIsAuthenticated(false);
          }
        } else {
          if (!cancelled) {
            setError('Failed to load comparison data');
            setIsAuthenticated(false);
          }
        }
      } catch {
        if (!cancelled) {
          setError('Failed to load comparison data');
          setIsAuthenticated(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [properties]);

  const removeProperty = (id: string) => {
    const next = selectedProperties.filter((p) => p.id !== id);
    setSelectedProperties(next);
    void persistSelection(next);
  };

  const addProperty = (id: string) => {
    if (selectedProperties.length >= MAX_COMPARISON) return;
    if (selectedProperties.some((p) => p.id === id)) return;

    const property = properties.find((p) => p.id === id);
    if (!property) return;

    const next = [...selectedProperties, property];
    setSelectedProperties(next);
    void persistSelection(next);
  };

  const availableProperties = properties.filter((p) => !selectedProperties.find((sp) => sp.id === p.id));
  const showAddColumn = selectedProperties.length < MAX_COMPARISON;
  const columnCount = selectedProperties.length + 1 + (showAddColumn ? 1 : 0);

  if (properties.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-border-default bg-surface-card p-8 text-center">
        <p className="text-lg font-semibold text-primary">No properties to compare</p>
        <p className="mt-2 text-sm text-muted-foreground">Add active listings to the inventory to compare them side by side.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mt-12">
        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${Math.min(selectedProperties.length + 2, MAX_COMPARISON + 1)}, minmax(220px, 1fr))` }}>
          {Array.from({ length: Math.max(2, selectedProperties.length + 1) }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-border bg-card p-4">
              <div className="aspect-video w-full rounded-lg bg-muted" />
              <div className="mt-3 h-4 w-3/4 rounded bg-muted" />
              <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
              <div className="mt-2 h-3 w-1/3 rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border-default bg-surface-card p-8 text-center">
        <p className="text-lg font-semibold text-primary">{error}</p>
        <button
          onClick={() => {
            setError(null);
            setLoading(true);
          }}
          className="mt-4 btn btn-primary"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mt-12">
      <div className="overflow-x-auto">
        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(220px, 1fr))` }}>
          <div className="space-y-4">
            <p className="font-semibold text-primary">Property</p>
            <p className="text-sm text-muted-foreground">Location</p>
            <p className="text-sm text-muted-foreground">Price</p>
            <p className="text-sm text-muted-foreground">Bedrooms</p>
            <p className="text-sm text-muted-foreground">Bathrooms</p>
            <p className="text-sm text-muted-foreground">Area (sq ft)</p>
          </div>

          {selectedProperties.map((property) => (
            <div key={property.id} className="relative rounded-xl border border-border bg-card p-4">
              <button
                onClick={() => removeProperty(property.id)}
                className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-muted"
                aria-label={`Remove ${property.title}`}
              >
                <X size={16} />
              </button>
              <img
                src={property.image}
                alt={`${property.title} preview`}
                className="aspect-video w-full rounded-lg object-cover"
              />
              <p className="mt-3 font-semibold text-primary">{property.title}</p>
              <p className="text-sm text-muted-foreground">{property.location}</p>
              <p className="mt-2 text-lg font-bold text-primary">{formatPrice(property.price)}</p>
              <p className="text-sm text-muted-foreground">{property.bedrooms} Bedrooms</p>
              <p className="text-sm text-muted-foreground">{property.bathrooms} Bathrooms</p>
              <p className="text-sm text-muted-foreground">{property.area_sqft} sq ft</p>
            </div>
          ))}

          {showAddColumn && (
            <div className="rounded-xl border-2 border-dashed border-border bg-muted p-4">
              <p className="mb-4 text-sm font-medium text-muted-foreground">Add Property</p>
              <select
                onChange={(e) => addProperty(e.target.value)}
                className="input w-full"
                defaultValue=""
                aria-label="Select property to add"
                disabled={availableProperties.length === 0}
              >
                <option value="" disabled>Select property</option>
                {availableProperties.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
