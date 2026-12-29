import { useDropzone, type FileRejection } from 'react-dropzone';
import { toast } from 'sonner';
import {
  MAX_IMAGES_PER_REVIEW,
  MAX_SELECTED_FILE_SIZE_BYTES,
} from '@/constants/review-images.constants';
import { compressImage } from '../../../utils/compressImage.util';
import type { ImagesFieldProps } from '../types';

export const useImagesField = ({
  form,
  existingImages = [],
  isPreparing,
  isSaving,
  setIsPreparing,
}: ImagesFieldProps) => {
  const images = form.watch('images') ?? [];
  const removedImageIds = form.watch('removed_image_ids') ?? [];

  const visibleExistingImages = existingImages.filter(({ id }) => !removedImageIds.includes(id));
  const total = visibleExistingImages.length + images.length;
  const remaining = Math.max(0, MAX_IMAGES_PER_REVIEW - total);

  const onDrop = async (accepted: File[], rejected: FileRejection[]) => {
    if (rejected.length > 0) {
      toast.error('Algunas fotos no se agregaron', {
        description: 'Solo se permiten imágenes JPG, PNG o WebP de hasta 15 MB.',
      });
    }

    if (accepted.length > remaining) {
      toast.warning(`Podés subir hasta ${MAX_IMAGES_PER_REVIEW} fotos por reseña`);
    }

    const selected = accepted.slice(0, remaining);
    if (selected.length === 0) return;

    setIsPreparing(true);
    const compressed: File[] = [];
    for (const file of selected) {
      try {
        compressed.push(await compressImage(file));
      } catch {
        // Se informa abajo, en un único aviso.
      }
    }

    if (compressed.length < selected.length) {
      toast.error('Algunas fotos no se pudieron leer', {
        description: 'Es posible que el archivo esté dañado. Probá con otra imagen.',
      });
    }

    // Se lee el valor actual: pudo cambiar mientras se comprimía.
    form.setValue('images', [...(form.getValues('images') ?? []), ...compressed], {
      shouldDirty: true,
      shouldValidate: true,
    });
    // Después de agregarlas: antes habría un instante para guardar sin ellas.
    setIsPreparing(false);
  };

  const isDisabled = remaining === 0 || isPreparing || isSaving;

  const dropzone = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
    },
    maxSize: MAX_SELECTED_FILE_SIZE_BYTES,
    disabled: isDisabled,
  });

  // El botón que tenía el foco desaparece con la miniatura.
  const focusPicker = () => dropzone.rootRef.current?.focus();

  const removeNewImage = (index: number) => {
    form.setValue(
      'images',
      images.filter((_, imageIndex) => imageIndex !== index),
      { shouldDirty: true, shouldValidate: true }
    );
    focusPicker();
  };

  const removeExistingImage = (imageId: string) => {
    form.setValue('removed_image_ids', [...removedImageIds, imageId], { shouldDirty: true });
    focusPicker();
  };

  return {
    ...dropzone,
    images,
    visibleExistingImages,
    total,
    isDisabled,
    removeNewImage,
    removeExistingImage,
  };
};
