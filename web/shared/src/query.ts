import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Photo links expire after 15 minutes, so lists are refetched well before that.
        staleTime: 60_000,
        refetchOnWindowFocus: true,
        // Client errors (bad filter, forbidden, not found) will not fix themselves.
        retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      },
    },
  });
}

/**
 * For an <img onError> on a signed photo link: fetch fresh links if the current ones may have expired.
 * A photo that fails on fresh data is genuinely broken, so this never loops.
 */
export function refetchIfOld(query: { dataUpdatedAt: number; refetch(): unknown }) {
  if (Date.now() - query.dataUpdatedAt > 60_000) query.refetch();
}
