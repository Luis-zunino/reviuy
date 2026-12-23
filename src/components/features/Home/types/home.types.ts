import type {
  FeaturedReview,
  HomeHighlights,
  HomeStats,
  TopReviewZone,
} from '@/modules/property-reviews/domain';

export interface HomeProps {
  /** null si no se pudieron cargar. */
  highlights: HomeHighlights | null;
}

export interface FeaturedReviewsProps {
  reviews: FeaturedReview[];
}

export interface SocialProofSectionProps {
  stats: HomeStats;
}

export interface ReviewedZonesProps {
  /** Al menos una. */
  zones: TopReviewZone[];
}
