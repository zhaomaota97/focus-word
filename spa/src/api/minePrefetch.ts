import type { QueryClient } from '@tanstack/react-query';
import { legacyApiQueryOptions } from '@/host/legacyPageRuntime';

export async function prefetchMine(queryClient: QueryClient): Promise<void> {
  await Promise.allSettled([
    queryClient.ensureQueryData(legacyApiQueryOptions('/bayuser/user')),
    queryClient.ensureQueryData(legacyApiQueryOptions('/uc/checkin')),
    queryClient.ensureQueryData(legacyApiQueryOptions('/wordsutils/continuous_checkin')),
    queryClient.ensureQueryData(legacyApiQueryOptions('/badge/user_awards/count')),
  ]);
}
