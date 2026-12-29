import { randomUUID } from 'node:crypto';
import { MAX_IMAGES_PER_REVIEW } from '@/constants/review-images.constants';
import { createError } from '@/lib/errors';
import { uploadImage, deleteImage, reserveUpload } from '@/lib/storage';
import type { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  ReviewImageRepository,
  ReviewImageUploadTarget,
  UploadReviewImageInput,
  UploadReviewImageResult,
  DeleteReviewImageInput,
  DeleteReviewImageResult,
  GetReviewImagesInput,
  GetReviewImagesOutput,
  ReviewImage,
} from '../../domain';

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export class SupabaseReviewImageRepository implements ReviewImageRepository {
  constructor(private readonly supabase: SupabaseServerClient) {}

  /**
   * Verifica dueño y límite. Va separado de `upload` para rechazar pedidos ajenos
   * antes de gastar CPU procesando la imagen.
   */
  async getUploadTarget(input: { reviewId: string }): Promise<ReviewImageUploadTarget> {
    // Verificar que la reseña existe y pertenece al usuario actual
    const { data: review, error: reviewError } = await this.supabase
      .from('reviews_public')
      .select('id, is_mine, address_osm_id')
      .eq('id', input.reviewId)
      .single();

    if (reviewError || !review) {
      throw createError('NOT_FOUND', 'Reseña no encontrada.');
    }

    if (!review.is_mine) {
      throw createError('FORBIDDEN', 'No tenés permiso para subir imágenes a esta reseña.');
    }

    // Verificar límite de imágenes
    const { count, error: countError } = await this.supabase
      .from('review_images')
      .select('id', { count: 'exact', head: true })
      .eq('review_id', input.reviewId);

    if (countError) {
      throw createError('INTERNAL_ERROR', 'Error al verificar el límite de imágenes.');
    }

    if ((count ?? 0) >= MAX_IMAGES_PER_REVIEW) {
      throw createError(
        'VALIDATION_ERROR',
        `El límite máximo es ${MAX_IMAGES_PER_REVIEW} imágenes por reseña.`
      );
    }

    return { reviewId: input.reviewId, osmId: review.address_osm_id, order: count ?? 0 };
  }

  async upload(input: UploadReviewImageInput): Promise<UploadReviewImageResult> {
    // Antes de subir: el límite del trigger recién actúa al insertar, con el archivo ya en R2.
    const { data: hasQuota, error: quotaError } = await this.supabase.rpc(
      'consume_review_image_upload_quota'
    );

    if (quotaError) {
      throw createError('INTERNAL_ERROR', 'Error al verificar el límite de imágenes.');
    }

    if (!hasQuota) {
      throw createError('RATE_LIMIT', 'Demasiadas imágenes. Intenta más tarde.');
    }

    const ext = input.filename.split('.').pop() ?? 'jpg';
    const uniqueName = `${Date.now()}-${randomUUID()}.${ext}`;
    const path = `reviews/${input.osmId}/${input.reviewId}/${uniqueName}`;

    // Antes de subir: si algo falla después, el cron elimina el objeto huérfano.
    await reserveUpload(path);

    const { url } = await uploadImage({ path, file: input.file, contentType: input.contentType });

    const { data: image, error: insertError } = await this.supabase
      .from('review_images')
      .insert({ review_id: input.reviewId, url, path, order: input.order })
      .select()
      .single();

    if (insertError || !image) {
      // No se borra el objeto acá: si se cortó la conexión, la fila pudo guardarse igual y
      // quedaría una foto rota. Si no se guardó, la reserva vence y lo elimina el cron.
      throw createError('INTERNAL_ERROR', 'Error al guardar la imagen.');
    }

    return { success: true, message: 'Imagen subida correctamente.', data: image as ReviewImage };
  }

  async delete(input: DeleteReviewImageInput): Promise<DeleteReviewImageResult> {
    // Borrar primero la fila: la policy review_images_delete_own solo deja pasar
    // al dueño de la reseña. review_images es legible por todos, así que borrar del
    // bucket antes permitía a cualquier usuario eliminar objetos ajenos de R2
    // (el DELETE filtrado por RLS no devuelve error, solo 0 filas).
    const { data: deleted, error: deleteError } = await this.supabase
      .from('review_images')
      .delete()
      .eq('id', input.imageId)
      .eq('review_id', input.reviewId)
      .select('path');

    if (deleteError) {
      throw createError('INTERNAL_ERROR', 'Error al eliminar el registro de la imagen.');
    }

    const image = deleted?.[0];

    if (!image) {
      throw createError('NOT_FOUND', 'Imagen no encontrada.');
    }

    // Si R2 falla no se revierte: el trigger ya encoló el path en storage_deletions.
    await deleteImage(image.path).catch(() => null);

    return { success: true, message: 'Imagen eliminada.' };
  }

  async getByReviewId(input: GetReviewImagesInput): Promise<GetReviewImagesOutput> {
    const { data, error } = await this.supabase
      .from('review_images')
      .select('*')
      .eq('review_id', input.reviewId)
      .order('created_at', { ascending: true });

    if (error) {
      throw createError('INTERNAL_ERROR', 'Error al obtener las imágenes.');
    }

    return (data ?? []) as ReviewImage[];
  }
}
