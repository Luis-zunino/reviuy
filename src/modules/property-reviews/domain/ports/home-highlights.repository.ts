import type {
  FeaturedReview,
  HighlightsLimitInput,
  HomeStats,
  TopReviewZone,
} from '../contracts/home-highlights.types';

export interface HomeHighlightsRepository {
  getStats(): Promise<HomeStats>;
  getFeaturedReviews(input: HighlightsLimitInput): Promise<FeaturedReview[]>;
  getTopZones(input: HighlightsLimitInput): Promise<TopReviewZone[]>;
}
