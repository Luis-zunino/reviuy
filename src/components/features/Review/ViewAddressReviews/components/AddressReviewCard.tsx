'use client';

import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar, ThumbsUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ReviewExcerptCard } from '@/components/common/ReviewExcerptCard';
import { PagesUrls } from '@/enums';
import type { AddressReviewCardProps } from './types';

export const AddressReviewCard = ({ review }: AddressReviewCardProps) => {
  const { push } = useRouter();
  const recommended = (review.rating ?? 0) >= 3.5;

  const daysSinceCreated = useMemo(() => {
    if (!review.created_at) return null;
    const now = new Date();
    return Math.floor(
      (now.getTime() - new Date(review.created_at).getTime()) / (1000 * 60 * 60 * 24)
    );
  }, [review.created_at]);

  const handleViewMore = () => {
    push(`${PagesUrls.REVIEW_DETAILS.replace(':id', review.id ?? '')}`);
  };

  return (
    <ReviewExcerptCard
      className="bg-white"
      quoteClassName="top-auto bottom-4 size-8"
      cornerLabel={recommended ? undefined : 'No recomiendo'}
      rating={review.rating}
      ratingSize="sm"
      title={review.title}
      description={review.description}
      footer={
        <>
          <div className="flex items-center gap-3 text-xs text-reviuy-gray-500 dark:text-reviuy-gray-400">
            {daysSinceCreated !== null && (
              <span className="flex items-center gap-1">
                <Calendar className="size-3.5" />
                Hace {daysSinceCreated}d
              </span>
            )}
            {review.likes !== null && review.likes !== undefined && review.likes > 0 && (
              <span className="flex items-center gap-1">
                <ThumbsUp className="size-3.5" />
                {review.likes}
              </span>
            )}
          </div>
          <Button onClick={handleViewMore} variant="seeMore" size="sm">
            Leer más
          </Button>
        </>
      }
    />
  );
};
