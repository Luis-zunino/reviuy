import { handleSupabaseError } from '@/lib/errors';
import { supabaseClient } from '@/lib/supabase/client';
import type {
  GetReviewsByAddressInput,
  ReviewWithVotesPublic,
  GetReviewByIdInput,
  GetReviewByIdOutput,
  GetReviewsByUserIdOutput,
  GetReviewsByRealEstateIdInput,
  GetReviewsByRealEstateIdOutput,
  GetUserReviewVoteInput,
  GetUserReviewVoteOutput,
  GetUserFavoriteReviewsOutput,
  IsReviewFavoriteInput,
  CheckUserReviewForAddressInput,
  CheckUserReviewForAddressOutput,
  HasUserReportedReviewInput,
  GetReviewsByZoneInput,
  GetReviewsByZoneOutput,
  GetReviewsNearbyInput,
  GetReviewsNearbyOutput,
  PropertyReviewReadRepository,
} from '../../domain';
import { getReviewImageUrl } from '@/utils/getReviewImageUrl.util';
import { normalizeSearchText } from '@/utils/normalizeSearchText.util';
type SupabaseBrowserClient = typeof supabaseClient;

export class SupabasePropertyReviewReadRepository implements PropertyReviewReadRepository {
  constructor(private readonly supabase: SupabaseBrowserClient) {}

  async getByAddress({ osmId }: GetReviewsByAddressInput): Promise<ReviewWithVotesPublic[]> {
    const { data, error } = await this.supabase
      .from('reviews_with_votes_public')
      .select('*')
      .eq('address_osm_id', osmId)
      .order('created_at', { ascending: false });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data;
  }

  async getById({ reviewId }: GetReviewByIdInput): Promise<GetReviewByIdOutput> {
    const { data, error } = await this.supabase
      .from('reviews_with_votes_public')
      .select(
        '*,review_rooms:review_rooms(*),review_images:review_images(*),real_estates:real_estates_public(id, name, description, rating, review_count, created_at, updated_at, deleted_at, dislikes, likes, total_votes)'
      )
      .eq('id', reviewId)
      // No por `order`: se repite después de quitar y agregar fotos.
      .order('created_at', { referencedTable: 'review_images' })
      .single();

    if (error) {
      // Solo "no existe" (o un id que no es uuid) es null. Devolver null ante un fallo
      // de red hacía pasar una edición por una reseña nueva.
      if (error.code === 'PGRST116' || error.code === '22P02') return null;
      throw handleSupabaseError(error);
    }

    const { review_images: images, ...review } = data;

    return {
      ...review,
      review_images: (images ?? []).flatMap((image) => {
        const url = getReviewImageUrl(image.path);
        return url ? [{ ...image, url }] : [];
      }),
    } as GetReviewByIdOutput;
  }

  async getByUserId(): Promise<GetReviewsByUserIdOutput> {
    const { data, error } = await this.supabase.rpc('get_reviews_by_current_user');

    if (error) {
      throw handleSupabaseError(error);
    }

    return data;
  }

  async getByRealEstateId({
    realEstateId,
  }: GetReviewsByRealEstateIdInput): Promise<GetReviewsByRealEstateIdOutput> {
    const { data, error } = await this.supabase
      .from('reviews_with_votes_public')
      .select('*')
      .eq('real_estate_id', realEstateId)
      .order('created_at', { ascending: false });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data || [];
  }

  async getUserVote({ reviewId }: GetUserReviewVoteInput): Promise<GetUserReviewVoteOutput> {
    const { data, error } = await this.supabase.rpc('get_user_review_vote', {
      p_review_id: reviewId,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data as GetUserReviewVoteOutput;
  }

  async getUserFavorites(): Promise<GetUserFavoriteReviewsOutput> {
    const { data, error } = await this.supabase.rpc('get_favorite_reviews_by_current_user');

    if (error) {
      throw handleSupabaseError(error);
    }

    return data ?? [];
  }

  async isFavorite({ reviewId }: IsReviewFavoriteInput): Promise<boolean> {
    const { data, error } = await this.supabase.rpc('is_review_favorite', {
      p_review_id: reviewId,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data;
  }

  async checkUserReviewForAddress({
    osmId,
    propertyType,
    apartmentNumber,
  }: CheckUserReviewForAddressInput): Promise<CheckUserReviewForAddressOutput> {
    const { data, error } = await this.supabase.rpc('check_user_review_for_address', {
      p_osm_id: osmId,
      p_property_type: propertyType?.trim() || undefined,
      p_apartment_number: apartmentNumber?.trim() || undefined,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data ? { id: data } : null;
  }

  async hasUserReportedReview({ reviewId }: HasUserReportedReviewInput): Promise<boolean> {
    const { data, error } = await this.supabase.rpc('has_user_reported_review', {
      p_review_id: reviewId,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data;
  }

  async searchByZone({
    query,
    limit = 20,
  }: GetReviewsByZoneInput): Promise<GetReviewsByZoneOutput> {
    const normalizedQuery = normalizeSearchText(query);
    // RPC en vez de .ilike() sobre la vista: el filtro no baja a la tabla por el
    // security_barrier y recorría todas las reseñas (ver search_reviews_by_address).
    const { data, error } = await this.supabase.rpc('search_reviews_by_address', {
      p_query: query,
      p_limit: limit,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    if (normalizedQuery.length === 0) {
      return data ?? [];
    }

    const accentInsensitiveResults = (data ?? []).filter((review) =>
      normalizeSearchText(review.address_text ?? '').includes(normalizedQuery)
    );

    if (accentInsensitiveResults.length > 0) {
      return accentInsensitiveResults;
    }

    const fallbackLimit = Math.max(limit * 5, 100);
    const { data: fallbackData, error: fallbackError } = await this.supabase
      .from('reviews_with_votes_public')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(fallbackLimit);

    if (fallbackError) {
      throw handleSupabaseError(fallbackError);
    }

    return (fallbackData ?? [])
      .filter((review) => normalizeSearchText(review.address_text ?? '').includes(normalizedQuery))
      .slice(0, limit);
  }

  async searchNearby({
    lat,
    lon,
    radiusDeg = 0.02,
    limit = 20,
  }: GetReviewsNearbyInput): Promise<GetReviewsNearbyOutput> {
    // RPC en vez de rangos .gte()/.lte() sobre la vista (mismo motivo que searchByZone)
    const { data, error } = await this.supabase.rpc('search_reviews_nearby', {
      p_lat: lat,
      p_lon: lon,
      p_radius: radiusDeg,
      p_limit: limit,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    return data ?? [];
  }
}
