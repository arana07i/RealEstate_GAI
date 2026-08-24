import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

// Singleton static client - prevents multiple client instances
let staticClient: SupabaseClient | null = null;
let initialized = false;

/** Cookie-less client for SSR/SSG public data fetching at build time */
export function createStaticClient(): SupabaseClient | null {
  if (initialized) return staticClient;
  initialized = true;

  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return null;
    }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    staticClient = createSupabaseClient(url, key);
    return staticClient;
  } catch {
    return null;
  }
}
