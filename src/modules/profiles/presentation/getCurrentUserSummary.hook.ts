import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { USER_KEYS } from '@/constants/query-keys.constant';
import { supabaseClient } from '@/lib/supabase/client';
import {
  ComposedProfileReadRepository,
  createGetCurrentUserSummaryQuery,
} from '@/modules/profiles';
import { SupabasePropertyReviewReadRepository } from '@/modules/property-reviews';
import { SupabaseRealEstateReadRepository } from '@/modules/real-estates';
import type { GetCurrentUserSummaryOutput } from '@/modules/profiles/domain';

const profileReadRepository = new ComposedProfileReadRepository({
  propertyReviewReadRepository: new SupabasePropertyReviewReadRepository(supabaseClient),
  realEstateReadRepository: new SupabaseRealEstateReadRepository(supabaseClient),
});

const getCurrentUserSummary = createGetCurrentUserSummaryQuery({
  profileReadRepository,
});

export const useGetCurrentUserSummary = (): UseQueryResult<GetCurrentUserSummaryOutput> => {
  return useQuery({
    queryKey: [USER_KEYS.currentUserSummary],
    queryFn: () => getCurrentUserSummary(),
  });
};
