/**
 * Lightweight, deterministic mock of the subset of the Supabase client surface
 * used across the repository and data-access layers. It implements the
 * chainable query-builder pattern and is itself thenable so `await query`
 * resolves to a configured response.
 *
 * Responses are queued per table so a single call that issues several queries
 * against the same table (e.g. `getAllUsers`) consumes them in order.
 */

export interface SupabaseMockResponse {
  data?: unknown;
  error?: { message: string; code?: string; details?: string } | null;
  count?: number | null;
}

type TableResponses = Record<string, SupabaseMockResponse[]>;

const CHAIN_METHODS = [
  'select',
  'insert',
  'update',
  'delete',
  'upsert',
  'eq',
  'neq',
  'ilike',
  'like',
  'gte',
  'lte',
  'gt',
  'lt',
  'in',
  'is',
  'or',
  'order',
  'range',
  'limit',
  'single',
  'maybeSingle',
  'throwOnError',
  'csv',
  'explain',
] as const;

export interface SupabaseMockOptions {
  /** Queued responses keyed by table name. */
  responses?: TableResponses;
  /** Default user returned by `auth.getUser`. */
  user?: { id: string; email?: string } | null;
  /** Default session returned by `auth.getSession`. */
  session?: unknown | null;
  /** Stripe customer id helper results, keyed by customer id. */
  authError?: { message: string } | null;
}

export function createSupabaseMock(options: SupabaseMockOptions = {}) {
  const { responses = {}, user = null, session = null, authError = null } = options;
  const queues: TableResponses = {};
  for (const [table, list] of Object.entries(responses)) {
    queues[table] = Array.isArray(list) ? [...list] : [list];
  }

  const defaultResponse: SupabaseMockResponse = { data: null, error: null, count: 0 };

  function makeBuilder(table: string) {
    const builder: Record<string, unknown> = {};
    for (const method of CHAIN_METHODS) {
      builder[method] = () => builder;
    }
    builder.then = (onFulfilled?: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) => {
      const queue = queues[table] ?? [];
      const response = queue.length ? queue.shift()! : defaultResponse;
      return Promise.resolve(response).then(onFulfilled as never, onRejected as never);
    };
    return builder;
  }

  return {
    from: (table: string) => makeBuilder(table),
    rpc: (fn: string) => makeBuilder(fn),
    auth: {
      getUser: async () => ({ data: { user }, error: authError }),
      getSession: async () => ({ data: { session }, error: authError }),
      signInWithPassword: async () => ({ data: { user, session }, error: authError }),
      signOut: async () => ({ error: authError }),
      updateUser: async () => ({ data: { user }, error: authError }),
      exchangeCodeForSession: async () => ({ data: { session }, error: authError }),
    },
    storage: {
      from: () => ({
        upload: async () => ({ data: { path: 'uploaded' }, error: null }),
        remove: async () => ({ data: [], error: null }),
        createSignedUrl: async () => ({ data: { signedUrl: 'https://example.com/x' }, error: null }),
      }),
    },
    channel: () => ({
      on: () => ({ subscribe: () => ({}) }),
      subscribe: () => ({}),
    }),
    removeChannel: () => ({}),
  };
}

/** Build a mock user object compatible with the auth layer. */
export function mockUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}
