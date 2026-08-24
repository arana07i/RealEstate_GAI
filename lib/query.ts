import { QueryClient, QueryClientConfig } from '@tanstack/react-query';

const queryClientConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      // Cache data for 5 minutes before considering it stale
      staleTime: 1000 * 60 * 5,
      // Garbage collect after 10 minutes of no observers
      gcTime: 1000 * 60 * 10,
      // Retry failed requests up to 2 times with exponential backoff
      retry: 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Don't refetch on window focus to reduce unnecessary requests
      refetchOnWindowFocus: false,
      // Don't refetch on mount if data is already cached
      refetchOnMount: false,
      // Don't refetch on reconnect to avoid network storms
      refetchOnReconnect: false,
      // Throw errors to be caught by error boundaries
      throwOnError: false,
    },
    mutations: {
      // Retry mutations once
      retry: 1,
      // Don't throw errors to be caught by error boundaries
      throwOnError: false,
    },
  },
};

export const createQueryClient = () => new QueryClient(queryClientConfig);
