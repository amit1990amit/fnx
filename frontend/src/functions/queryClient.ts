import { QueryClient } from '@tanstack/react-query';

/** The app's query client: reads and writes are never retried automatically and focus does not refetch. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}
