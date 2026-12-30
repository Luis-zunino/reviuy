import { useReportDialog } from '@/components/common/ReportDialog/hooks';
import { reportReviewReasons } from '@/constants/report-review-reasons.constant';
import { useHasUserReportedReview, useReportReview } from '@/modules/property-reviews/presentation';
import type { UseReportReviewButtonProps } from './types';

export const useReportReviewButton = ({ review }: UseReportReviewButtonProps) => {
  const reviewId = review.id ?? '';
  const { mutateAsync, isPending } = useReportReview();
  const { data: hasReported } = useHasUserReportedReview(reviewId);
  const dialog = useReportDialog({
    sendReport: (values, options) => mutateAsync({ review_id: reviewId, ...values }, options),
  });

  return {
    ...dialog,
    isPending,
    showReportedButton: !review.is_mine,
    hasReported,
    reportReasons: reportReviewReasons,
  };
};
