'use client';

import { useAuthMutation } from '@/shared/auth/useAuthMutation.hook';
import { deleteReviewImageAction } from './review-images.actions';

interface DeleteReviewImageVariables {
  imageId: string;
  reviewId: string;
}

export const useDeleteReviewImage = () => {
  return useAuthMutation({
    authErrorMessage: 'Debes iniciar sesión para eliminar imágenes',
    // El formulario informa un único resumen con las fotos que fallaron y, al terminar
    // con todas, invalida la reseña una sola vez.
    showErrorToast: false,
    mutationFn: ({ imageId, reviewId }: DeleteReviewImageVariables) =>
      deleteReviewImageAction(imageId, reviewId),
    mutationOptions: { mutationKey: ['delete-review-image'] },
  });
};
