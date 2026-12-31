import { REAL_ESTATE_REVIEWS } from '@/constants/query-keys.constant';
import { useAuthMutation } from '@/shared/auth/useAuthMutation.hook';
import { useQuery } from '@tanstack/react-query';
import { reportRealEstateAction } from '@/modules/moderation/presentation';
import { supabaseClient } from '@/lib/supabase/client';
import {
  createHasUserReportedRealEstateQuery,
  SupabaseRealEstateReadRepository,
} from '@/modules/real-estates';

const repository = new SupabaseRealEstateReadRepository(supabaseClient);
const hasUserReportedRealEstate = createHasUserReportedRealEstateQuery({ repository });

export const useReportRealEstate = () => {
  return useAuthMutation({
    mutationFn: reportRealEstateAction,
    invalidateQueryKeys: [[REAL_ESTATE_REVIEWS.hasUserReportedRealEstate]],
  });
};

export const useHasUserReportedRealEstate = (realEstateId?: string) => {
  return useQuery({
    queryKey: [REAL_ESTATE_REVIEWS.hasUserReportedRealEstate, realEstateId],
    queryFn: () => hasUserReportedRealEstate({ realEstateId }),
    enabled: !!realEstateId,
    staleTime: 5 * 60 * 1000,
  });
};
