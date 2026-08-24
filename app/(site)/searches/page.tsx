'use client';

import { useEffect, useState } from 'react';
import { Bell, Search, Trash2 } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';

interface SavedSearch { id: string; name: string; filters?: Record<string, unknown>; alert_enabled: boolean; alert_frequency?: string | null; }

export default function SavedSearchesPage() {
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const [requiresSignIn, setRequiresSignIn] = useState(false);

  useEffect(() => {
    void fetch('/api/admin/saved-searches').then(async (response) => {
      if (response.status === 401) { setRequiresSignIn(true); return; }
      if (!response.ok) throw new Error('Unable to load saved searches');
      const data = await response.json();
      setSearches(data.searches ?? []);
    }).catch(() => setSearches([])).finally(() => setLoading(false));
  }, []);

  async function deleteSearch(id: string) {
    const response = await fetch('/api/admin/saved-searches', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (response.ok) setSearches((current) => current.filter((search) => search.id !== id));
  }

  return <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-16"><div className="mx-auto max-w-2xl text-center"><h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">Saved Searches</h1><p className="mt-4 text-base sm:text-lg text-text-secondary">Manage alerts for searches saved from your account.</p></div><div className="mt-10">{loading ? <p className="text-center text-sm text-text-secondary" role="status">Loading saved searches…</p> : requiresSignIn ? <EmptyState icon="search" title="Sign in to view saved searches" description="Save a search from your account to receive property alerts." action={{ label: 'Sign in', href: '/auth/login?redirect=/searches' }} /> : searches.length === 0 ? <EmptyState icon="search" title="No saved searches" description="Saved search creation is available from the authenticated search experience." action={{ label: 'Browse properties', href: '/#listings' }} /> : <div className="space-y-4">{searches.map((search) => <div key={search.id} className="card p-5"><div className="flex items-center justify-between gap-4"><div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10"><Search size={24} className="text-accent" /></div><div><h2 className="font-semibold text-text-primary">{search.name}</h2>{search.alert_enabled && <p className="mt-1 flex items-center gap-1 text-xs text-accent"><Bell size={12} /> {search.alert_frequency || 'enabled'}</p>}</div></div><button type="button" onClick={() => void deleteSearch(search.id)} className="p-2 text-text-secondary hover:text-error transition-colors" aria-label={`Delete ${search.name}`}><Trash2 size={16} /></button></div></div>)}</div>}</div></div>;
}
