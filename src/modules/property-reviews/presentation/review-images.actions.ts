'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';
import { SupabaseReviewImageRepository } from '../infrastructure/repositories/supabase-review-image.repository';
import { processImageForUpload } from '@/lib/storage';
import {
  ALLOWED_MIME_TYPES,
  MAX_INPUT_FILE_SIZE_BYTES,
  MAX_OUTPUT_FILE_SIZE_BYTES,
} from '@/constants/review-images.constants';

export const uploadReviewImageAction = withActionErrors(
  async (reviewId: string, formData: FormData) => {
    const { supabase, rateLimit } = await createServerActionDeps();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión para subir imágenes.');
    const userId = user.id;

    await rateLimit(`upload_review_image:${userId}`, 'review_image');

    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw createError('INVALID_INPUT', 'No se recibió ningún archivo.');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw createError('INVALID_INPUT', 'Solo se permiten imágenes JPG, PNG o WebP.');
    }

    if (file.size > MAX_INPUT_FILE_SIZE_BYTES) {
      throw createError('INVALID_INPUT', 'La imagen es demasiado pesada.');
    }

    const repository = new SupabaseReviewImageRepository(supabase);
    const target = await repository.getUploadTarget({ reviewId });

    const originalBuffer = Buffer.from(await file.arrayBuffer());
    const processedImage = await processImageForUpload({
      buffer: originalBuffer,
      filename: file.name,
    });

    if (processedImage.buffer.length > MAX_OUTPUT_FILE_SIZE_BYTES) {
      throw createError(
        'INVALID_INPUT',
        'La imagen optimizada sigue siendo muy pesada. Probá con una imagen de menor resolución.'
      );
    }

    return repository.upload({
      ...target,
      file: processedImage.buffer,
      filename: processedImage.filename,
      contentType: processedImage.contentType,
    });
  }
);

export const deleteReviewImageAction = withActionErrors(
  async (imageId: string, reviewId: string) => {
    const { supabase, rateLimit } = await createServerActionDeps();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión para eliminar imágenes.');

    await rateLimit(`delete_review_image:${user.id}`, 'review_image');

    const repository = new SupabaseReviewImageRepository(supabase);

    return repository.delete({ imageId, reviewId });
  }
);

export async function getReviewImagesAction(reviewId: string) {
  const { supabase } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión para ver imágenes.');

  const repository = new SupabaseReviewImageRepository(supabase);

  return repository.getByReviewId({ reviewId });
}
