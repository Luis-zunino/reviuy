import type { VoidQueryHandler } from '@/shared/kernel/contracts/query.contract';
import type { HomeHighlights, HomeHighlightsRepository } from '../../domain';

/** 4 para la grilla de destacadas y 2 para el hero. */
const FEATURED_REVIEWS_LIMIT = 6;
const TOP_ZONES_LIMIT = 6;

export interface GetHomeHighlightsQueryDependencies {
  homeHighlightsRepository: HomeHighlightsRepository;
}

export const createGetHomeHighlightsQuery = ({
  homeHighlightsRepository,
}: GetHomeHighlightsQueryDependencies): VoidQueryHandler<HomeHighlights> => {
  return async () => {
    const [stats, featuredReviews, topZones] = await Promise.all([
      homeHighlightsRepository.getStats(),
      homeHighlightsRepository.getFeaturedReviews({ limit: FEATURED_REVIEWS_LIMIT }),
      homeHighlightsRepository.getTopZones({ limit: TOP_ZONES_LIMIT }),
    ]);

    return { stats, featuredReviews, topZones };
  };
};
