import { useReportDialog } from '@/components/common/ReportDialog/hooks';
import { reportReviewReasons } from '@/constants/report-review-reasons.constant';
import {
  useHasUserReportedRealEstateReview,
  useReportRealEstateReview,
} from '@/modules/real-estates/presentation';
import type { UseReportRealEstateReviewButtonProps } from './types';

export const useReportRealEstateReviewButton = ({
  review,
}: UseReportRealEstateReviewButtonProps) => {
  const reviewId = review?.id ?? '';
  const { mutateAsync, isPending } = useReportRealEstateReview();
  const { data: hasReported } = useHasUserReportedRealEstateReview(reviewId);
  const dialog = useReportDialog({
    sendReport: async (values, options) => {
      if (!reviewId) return;
      await mutateAsync({ review_id: reviewId, ...values }, options);
    },
  });

  return {
    ...dialog,
    isPending,
    showReportedButton: !review?.is_mine,
    hasReported,
    reportReasons: reportReviewReasons,
  };
};
