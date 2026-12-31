import type { VoidQueryHandler } from '@/shared/kernel/contracts/query.contract';
import type { HomeHighlights, HomeHighlightsRepository } from '../../domain';

/** 4 para la grilla de destacadas y 2 para el hero. */
const FEATURED_REVIEWS_LIMIT = 6;
const TOP_ZONES_LIMIT = 6;

export interface GetHomeHighlightsQueryDependencies {
  homeHighlightsRepository: HomeHighlightsRepository;
}

const valueOr = <T, F>(result: PromiseSettledResult<T>, fallback: F): T | F => {
  if (result.status === 'fulfilled') return result.value;

  console.error('No se pudo cargar una sección de la home:', result.reason);
  return fallback;
};

/** Si falla una consulta se omite su sección; si fallan todas, lanza el error. */
export const createGetHomeHighlightsQuery = ({
  homeHighlightsRepository,
}: GetHomeHighlightsQueryDependencies): VoidQueryHandler<HomeHighlights> => {
  return async () => {
    const [stats, featuredReviews, topZones] = await Promise.allSettled([
      homeHighlightsRepository.getStats(),
      homeHighlightsRepository.getFeaturedReviews({ limit: FEATURED_REVIEWS_LIMIT }),
      homeHighlightsRepository.getTopZones({ limit: TOP_ZONES_LIMIT }),
    ]);

    if (
      stats.status === 'rejected' &&
      featuredReviews.status === 'rejected' &&
      topZones.status === 'rejected'
    ) {
      throw stats.reason;
    }

    return {
      stats: valueOr(stats, null),
      featuredReviews: valueOr(featuredReviews, []),
      topZones: valueOr(topZones, []),
    };
  };
};
