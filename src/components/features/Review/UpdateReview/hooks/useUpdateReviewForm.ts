'use client';

import { useGetReviewById } from '@/modules/property-reviews';
import { useCreateOrUpdateReviewForm } from '../../hooks';
import { useParams } from 'next/navigation';

export const useUpdateReviewForm = () => {
  const params = useParams();
  const reviewId = typeof params.id === 'string' ? params.id : '';
  const { data: reviewData, isLoading } = useGetReviewById({ id: reviewId });

  const props = useCreateOrUpdateReviewForm({
    defaultValues: reviewData,
    isUpdate: true,
  });

  return {
    ...props,
    isLoading,
    // Sin datos no hay nada que editar. No alcanza con `error`: una recarga en segundo
    // plano fallida lo informa pero conserva los datos, y no debe cerrar el formulario.
    isError: !isLoading && !reviewData,
    defaultRealEstateId: reviewData?.real_estate_id,
  };
};
