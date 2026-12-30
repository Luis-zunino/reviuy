'use client';

import { deleteRealEstateReviewAction } from '@/modules/real-estates/presentation';
import { useAuthMutation } from '@/shared/auth/useAuthMutation.hook';

export const useDeleteRealEstateReview = () => {
  return useAuthMutation({
    mutationFn: ({ reviewId }: { reviewId: string }) => deleteRealEstateReviewAction(reviewId),
  });
};
