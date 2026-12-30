import { createError, handleSupabaseError } from '@/lib/errors';
import { deleteImage } from '@/lib/storage';
import type { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  CreatePropertyReviewInput,
  CreatePropertyReviewResult,
  UpdatePropertyReviewInput,
  UpdatePropertyReviewResult,
  DeletePropertyReviewInput,
  DeletePropertyReviewResult,
  VotePropertyReviewInput,
  VotePropertyReviewResult,
  ToggleFavoritePropertyReviewInput,
  ToggleFavoritePropertyReviewResult,
  PropertyReviewCommandRepository,
  ReviewRoom,
} from '../../domain';

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const PUBLIC_REVIEW_SELECT = `
  id,
  real_estate_id,
  title,
  description,
  rating,
  property_type,
  address_text,
  address_osm_id,
  latitude,
  longitude,
  zone_rating,
  winter_comfort,
  summer_comfort,
  humidity,
  created_at,
  updated_at,
  apartment_number,
  real_estate_experience
`;

/** Obtener rooms de una review desde review_rooms. */
async function fetchReviewRooms(
  supabase: SupabaseServerClient,
  reviewId: string
): Promise<ReviewRoom[]> {
  const { data } = await supabase
    .from('review_rooms')
    .select('id, review_id, room_type, area_m2')
    .eq('review_id', reviewId)
    .order('id', { ascending: true });

  return (data ?? []) as ReviewRoom[];
}

export class SupabasePropertyReviewCommandRepository implements PropertyReviewCommandRepository {
  constructor(private readonly supabase: SupabaseServerClient) {}

  async create(input: CreatePropertyReviewInput): Promise<CreatePropertyReviewResult> {
    const { review_rooms, ...reviewData } = input;

    const {
      data: { user },
    } = await this.supabase.auth.getUser();

    if (!user) {
      throw createError('UNAUTHORIZED');
    }

    const { data: rpcResult, error: rpcError } = await this.supabase.rpc('create_review', {
      p_title: reviewData.title,
      p_description: reviewData.description,
      p_rating: reviewData.rating,
      p_address_text: reviewData.address_text,
      p_address_osm_id: reviewData.address_osm_id,
      p_latitude: reviewData.latitude,
      p_longitude: reviewData.longitude,
      p_real_estate_id: reviewData.real_estate_id ?? null,
      p_property_type: reviewData.property_type ?? null,
      p_zone_rating: reviewData.zone_rating ?? null,
      p_winter_comfort: reviewData.winter_comfort ?? null,
      p_summer_comfort: reviewData.summer_comfort ?? null,
      p_humidity: reviewData.humidity ?? null,
      p_real_estate_experience: reviewData.real_estate_experience ?? null,
      p_apartment_number: reviewData.apartment_number ?? null,
      p_review_rooms: review_rooms && review_rooms.length > 0 ? review_rooms : null,
    });

    if (rpcError) {
      throw handleSupabaseError(rpcError);
    }

    if (!rpcResult.success) {
      throw createError('VALIDATION_ERROR', rpcResult.error ?? rpcResult.message);
    }

    const reviewId = rpcResult.review_id;

    // Leer datos creados desde la vista pública
    const { data: insertedReview, error: fetchReviewError } = await this.supabase
      .from('reviews_public')
      .select(PUBLIC_REVIEW_SELECT)
      .eq('id', reviewId)
      .single();

    const insertedRooms = await fetchReviewRooms(this.supabase, reviewId);

    if (fetchReviewError) {
      return {
        success: true,
        message:
          insertedRooms.length > 0
            ? `Reseña creada exitosamente con ${insertedRooms.length} habitaciones`
            : 'Reseña creada',
        data: {
          id: reviewId,
          real_estate_id: reviewData.real_estate_id ?? null,
          title: reviewData.title,
          description: reviewData.description,
          rating: reviewData.rating,
          property_type: reviewData.property_type ?? null,
          address_text: reviewData.address_text,
          address_osm_id: reviewData.address_osm_id,
          latitude: reviewData.latitude,
          longitude: reviewData.longitude,
          zone_rating: reviewData.zone_rating ?? null,
          winter_comfort: reviewData.winter_comfort ?? null,
          summer_comfort: reviewData.summer_comfort ?? null,
          humidity: reviewData.humidity ?? null,
          real_estate_experience: reviewData.real_estate_experience ?? null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          apartment_number: reviewData.apartment_number || null,
          review_rooms: insertedRooms,
        },
      };
    }

    return {
      success: true,
      message:
        insertedRooms.length > 0
          ? `Reseña creada exitosamente con ${insertedRooms.length} habitaciones`
          : 'Reseña creada',
      data: {
        ...insertedReview,
        review_rooms: insertedRooms,
      },
    };
  }

  async update(input: UpdatePropertyReviewInput): Promise<UpdatePropertyReviewResult> {
    const { reviewId, review_rooms, ...updateData } = input;

    // Verificar ownership desde la vista pública
    const { data: review, error: fetchError } = await this.supabase
      .from('reviews_public')
      .select('id, is_mine')
      .eq('id', reviewId)
      .single();

    if (fetchError || !review) {
      return {
        success: false,
        message: 'Reseña no encontrada',
        error: 'NOT_FOUND',
      };
    }

    if (!review.is_mine) {
      return {
        success: false,
        message: 'No tienes permiso para actualizar esta reseña',
        error: 'FORBIDDEN',
      };
    }

    // UPDATE via RPC (bypasea RETURNING * de PostgREST, que necesita SELECT)
    const rpcResult = await this.supabase.rpc('update_review', {
      p_review_id: reviewId,
      p_title: updateData.title ?? null,
      p_description: updateData.description ?? null,
      p_rating: updateData.rating ?? null,
      p_property_type: updateData.property_type ?? null,
      p_address_text: updateData.address_text ?? null,
      p_address_osm_id: updateData.address_osm_id ?? null,
      p_latitude: updateData.latitude ?? null,
      p_longitude: updateData.longitude ?? null,
      p_zone_rating: updateData.zone_rating ?? null,
      p_winter_comfort: updateData.winter_comfort ?? null,
      p_summer_comfort: updateData.summer_comfort ?? null,
      p_humidity: updateData.humidity ?? null,
      p_real_estate_id: updateData.real_estate_id ?? null,
      p_real_estate_experience: updateData.real_estate_experience ?? null,
      p_apartment_number: updateData.apartment_number ?? null,
      // Fix: mandar ARRAY (no string). structuredClone(JSON.stringify(x)) producía un string
      // que update_review rechaza con jsonb_typeof <> 'array' (rompía TODA edición).
      // Mismo patrón que create(): el array va directo, sin clonar.
      p_review_rooms: review_rooms !== undefined ? review_rooms : null,
    });

    const { data: updateResult, error: updateError } = rpcResult;

    if (updateError) {
      throw handleSupabaseError(updateError);
    }

    if (!updateResult?.success) {
      throw createError('VALIDATION_ERROR', updateResult?.error ?? 'Error al actualizar la reseña');
    }

    // Los rooms se reemplazan atómicamente dentro de update_review vía p_review_rooms
    // (Fix: elimina los writes directos por REST a review_rooms).

    // Obtener review completa desde la vista pública
    const { data: completeReview, error: reviewError } = await this.supabase
      .from('reviews_public')
      .select(PUBLIC_REVIEW_SELECT)
      .eq('id', reviewId)
      .single();

    const rooms = await fetchReviewRooms(this.supabase, reviewId);

    if (reviewError || !completeReview) {
      return {
        success: true,
        message: 'Reseña actualizada',
      };
    }

    return {
      success: true,
      message: 'Reseña actualizada',
      data: {
        ...completeReview,
        review_rooms: rooms,
      },
    };
  }

  async delete(input: DeletePropertyReviewInput): Promise<DeletePropertyReviewResult> {
    const { reviewId } = input;

    // Verificar ownership desde la vista pública
    const { data: review, error: fetchError } = await this.supabase
      .from('reviews_public')
      .select('id, is_mine')
      .eq('id', reviewId)
      .single();

    if (fetchError) {
      throw handleSupabaseError(fetchError);
    }

    if (!review) {
      return {
        success: false,
        message: 'Reseña no encontrada',
        error: 'NOT_FOUND',
      };
    }

    if (!review.is_mine) {
      return {
        success: false,
        message: 'No tienes permiso para eliminar esta reseña',
        error: 'FORBIDDEN',
      };
    }

    // Leer los paths antes del soft delete: delete_review_safe elimina las filas de
    // review_images y, una vez borrada, la reseña deja de ser visible.
    const { data: images } = await this.supabase
      .from('review_images')
      .select('path')
      .eq('review_id', reviewId);

    // Soft delete via RPC (SECURITY DEFINER, maneja ownership y auditoría internamente)
    // oxlint-disable-next-line react-doctor/server-sequential-independent-await -- orden real: delete_review_safe borra las filas de review_images, por eso los paths se leen antes. Paralelizar perdería los paths.
    const { error: deleteError } = await this.supabase.rpc('delete_review_safe', {
      review_id_param: reviewId,
    });

    if (deleteError) {
      throw handleSupabaseError(deleteError);
    }

    // Best-effort: un fallo en R2 no revierte el borrado ya confirmado en la base; el
    // path queda en storage_deletions y lo reintenta el cron.
    await Promise.allSettled((images ?? []).map((image) => deleteImage(image.path)));

    return {
      success: true,
      message: 'Reseña eliminada correctamente',
    };
  }

  async vote(input: VotePropertyReviewInput): Promise<VotePropertyReviewResult> {
    const { reviewId, voteType } = input;

    const { data, error } = await this.supabase.rpc('vote_review', {
      p_review_id: reviewId,
      p_vote_type: voteType,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    // Fix: el RPC devuelve {success:false, error} para rejections de negocio (ej. self-vote M4,
    // rate limit). Antes se devolvía success:true ciegamente y la UI quedaba colgada sin toast.
    if (data && data.success === false) {
      throw createError('VALIDATION_ERROR', data.error ?? 'No se pudo registrar el voto');
    }

    return {
      success: true,
      message: 'Voto registrado',
      ...data,
    };
  }

  async toggleFavorite(
    input: ToggleFavoritePropertyReviewInput
  ): Promise<ToggleFavoritePropertyReviewResult> {
    const { reviewId } = input;

    const { data, error } = await this.supabase.rpc('toggle_favorite_review', {
      p_review_id: reviewId,
    });

    if (error) {
      throw handleSupabaseError(error);
    }

    return {
      success: true,
      message: 'Favorito actualizado',
      favorited: data?.is_favorite,
      ...data,
    };
  }
}
