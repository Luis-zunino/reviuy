'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { DeleteReviewDialog } from '@/components/common';
import { useDeleteReview } from '@/modules/property-reviews/presentation';
import { useRouter } from 'next/navigation';
import { REVIEW_KEYS } from '@/constants/query-keys.constant';
import { PagesUrls } from '@/enums/pagesUrls.enum';
import type { DeleteReviewButtonProps } from './types';
import { toast } from 'sonner';

export const DeleteReviewButton: React.FC<DeleteReviewButtonProps> = ({
  review,
  showText = false,
  variant = 'ghost',
  size = 'sm',
  className = '',
}) => {
  const { replace } = useRouter();
  const queryClient = useQueryClient();
  const deletedReviewIdRef = useRef<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { mutateAsync, isPending } = useDeleteReview();

  // Al salir y no antes: quitar la reseña de la caché con el detalle abierto lo
  // reemplazaría por un error antes de navegar.
  useEffect(
    () => () => {
      if (!deletedReviewIdRef.current) return;
      queryClient.removeQueries({
        queryKey: [REVIEW_KEYS.getReviewById, deletedReviewIdRef.current],
      });
    },
    [queryClient]
  );

  // Si no es el propietario, no mostrar el componente
  if (!review.is_mine) {
    return null;
  }

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!review.id) return null;
    toast.loading('Eliminando reseña...', {
      id: `delete-${review.id}`,
    });
    await mutateAsync(
      { reviewId: review.id },
      {
        onSuccess: (data) => {
          toast.dismiss(`delete-${review.id}`);
          if (data.success) {
            toast.success('Reseña eliminada', {
              description: data.message,
            });
            deletedReviewIdRef.current = review.id;
            // No `back()`: la página anterior puede ser otra vista de la reseña borrada.
            replace(
              review.address_osm_id
                ? PagesUrls.ADDRESS_DETAILS.replace(':osmId', review.address_osm_id)
                : PagesUrls.HOME
            );
            setShowDeleteDialog(false);
          } else {
            toast.error('Error al eliminar', {
              description: data.message || 'No se pudo eliminar la reseña',
            });
          }
        },
        onError: () => {
          toast.dismiss(`delete-${review.id}`);
          toast.error('Error inesperado', {
            description: 'No se pudo eliminar la reseña. Inténtalo de nuevo.',
          });
        },
      }
    );
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleDeleteClick}
        className={`text-red-600 hover:text-red-700 hover:bg-red-50 ${className}`}
        disabled={isPending}
        icon={Trash2}
        iconPosition="left"
        title="Eliminar"
      >
        {showText && <span className="hidden sm:inline ml-2">Eliminar</span>}
      </Button>

      <DeleteReviewDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleConfirmDelete}
        reviewTitle={review.title}
        isDeleting={isPending}
      />
    </>
  );
};
