import { REAL_ESTATE_REVIEWS } from '@/constants/query-keys.constant';
import { useAuthMutation } from '@/shared/auth/useAuthMutation.hook';
import { useQuery } from '@tanstack/react-query';
import { reportRealEstateReviewAction } from '@/modules/moderation/presentation';
import { supabaseClient } from '@/lib/supabase/client';
import {
  createHasUserReportedRealEstateReviewQuery,
  SupabaseRealEstateReadRepository,
} from '@/modules/real-estates';

const repository = new SupabaseRealEstateReadRepository(supabaseClient);
const hasUserReportedRealEstateReview = createHasUserReportedRealEstateReviewQuery({
  repository,
});

export const useReportRealEstateReview = () => {
  return useAuthMutation({
    mutationFn: reportRealEstateReviewAction,
    invalidateQueryKeys: [[REAL_ESTATE_REVIEWS.hasUserReportedRealEstateReview]],
  });
};

export const useHasUserReportedRealEstateReview = (reviewId: string) => {
  return useQuery({
    queryKey: [REAL_ESTATE_REVIEWS.hasUserReportedRealEstateReview, reviewId],
    queryFn: () => hasUserReportedRealEstateReview({ reviewId }),
    enabled: !!reviewId,
    staleTime: 5 * 60 * 1000,
  });
};
