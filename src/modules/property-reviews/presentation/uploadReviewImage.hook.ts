'use client';

import { uploadReviewImageAction } from './review-images.actions';
import { useAuthMutation } from '@/shared/auth/useAuthMutation.hook';

interface UploadReviewImageVariables {
  reviewId: string;
  file: File;
}

export const useUploadReviewImage = () => {
  return useAuthMutation({
    authErrorMessage: 'Debes iniciar sesión para subir imágenes',
    // El formulario informa un único resumen con las fotos que fallaron y, al terminar
    // con todas, invalida la reseña una sola vez.
    showErrorToast: false,
    mutationFn: async ({ reviewId, file }: UploadReviewImageVariables) => {
      const formData = new FormData();
      formData.append('file', file);

      return uploadReviewImageAction(reviewId, formData);
    },
    mutationOptions: { mutationKey: ['upload-review-image'] },
  });
};
