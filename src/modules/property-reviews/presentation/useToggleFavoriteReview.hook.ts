import { USER_KEYS } from '@/constants/query-keys.constant';
import { toggleFavoriteReviewAction } from '@/modules/property-reviews/presentation';
import { useToggleFavorite } from '@/shared/api';

export const useToggleFavoriteReview = () =>
  useToggleFavorite<{ reviewId: string }>(
    ({ reviewId }) => toggleFavoriteReviewAction(reviewId),
    [[USER_KEYS.currentUserSummary], ['isFavoriteReview']]
  );
