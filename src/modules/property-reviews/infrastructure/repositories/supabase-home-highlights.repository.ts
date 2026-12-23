import type { SupabaseClient } from '@supabase/supabase-js';
import { handleSupabaseError } from '@/lib/errors';
import type { Database } from '@/types/supabase';
import type {
  FeaturedReview,
  HighlightsLimitInput,
  HomeHighlightsRepository,
  HomeStats,
  TopReviewZone,
} from '../../domain';

/** Sin esto, una base que no responde dejaría colgado el build o la página. */
const QUERY_TIMEOUT_MS = 5_000;

export class SupabaseHomeHighlightsRepository implements HomeHighlightsRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async getStats(): Promise<HomeStats> {
    const { data, error } = await this.supabase
      .rpc('get_home_stats')
      .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS))
      .single();

    if (error) throw handleSupabaseError(error);

    return {
      reviewCount: data.review_count,
      addressCount: data.address_count,
      realEstateCount: data.real_estate_count,
    };
  }

  async getFeaturedReviews({ limit }: HighlightsLimitInput): Promise<FeaturedReview[]> {
    const { data, error } = await this.supabase
      .rpc('get_featured_reviews', { p_limit: limit })
      .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS));

    if (error) throw handleSupabaseError(error);

    return data.map(({ zone, region, ...review }) => ({
      ...review,
      location: zone && region ? `${zone}, ${region}` : null,
    }));
  }

  async getTopZones({ limit }: HighlightsLimitInput): Promise<TopReviewZone[]> {
    const { data, error } = await this.supabase
      .rpc('get_top_review_zones', { p_limit: limit })
      .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS));

    if (error) throw handleSupabaseError(error);

    return data.map((row) => ({
      name: row.zone,
      region: row.region,
      reviewCount: row.review_count,
      avgZoneRating: row.avg_zone_rating,
      latestReviewTitle: row.latest_review_title,
    }));
  }
}
