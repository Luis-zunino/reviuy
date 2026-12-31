import { REVIEW_KEYS } from '@/constants/query-keys.constant';
import { supabaseClient } from '@/lib/supabase/client';
import {
  createHasUserReportedReviewQuery,
  SupabasePropertyReviewReadRepository,
} from '@/modules/property-reviews';
import { useAuthMutation } from '@/shared/auth/useAuthMutation.hook';
import { useQuery } from '@tanstack/react-query';
import { reportReviewAction } from '@/modules/moderation/presentation';

const propertyReviewReadRepository = new SupabasePropertyReviewReadRepository(supabaseClient);
const hasUserReportedReview = createHasUserReportedReviewQuery({
  propertyReviewReadRepository,
});

/**
 * Hook para reportar una review
 */
export const useReportReview = () => {
  return useAuthMutation({
    mutationFn: reportReviewAction,
    invalidateQueryKeys: [[REVIEW_KEYS.hasUserReportedReview]],
  });
};

/**
 * Hook para verificar si el usuario ya reportó una review
 */
export const useHasUserReportedReview = (reviewId: string) => {
  return useQuery({
    queryKey: [REVIEW_KEYS.hasUserReportedReview, reviewId],
    queryFn: () => hasUserReportedReview({ reviewId }),
    enabled: !!reviewId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
};
