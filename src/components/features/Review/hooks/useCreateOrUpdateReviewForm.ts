'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { useParams, useRouter } from 'next/navigation';
import { REVIEW_KEYS } from '@/constants/query-keys.constant';
import { PagesUrls } from '@/enums/pagesUrls.enum';
import type { UseCreateOrUpdateReviewFormProps } from './types';
import { useAuthContext } from '@/components/providers/AuthProvider';
import { formReviewSchema, FormReviewSchema } from '@/schemas/review.schema';
import { formatDataToBackend, getDefaultValues } from '../utils';
import { useDebounce } from '@/hooks/useDebounce.hook';
import { getAddressOsmId } from '@/utils/getAddressOsmId.util';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useCheckUserReviewForAddress,
  useCreateReview,
  useDeleteReviewImage,
  useUploadReviewImage,
  useUpdateReview,
} from '@/modules/property-reviews';
import { type NominatimEntity } from '@/modules/addresses';
import { type ReviewPublicWithRelations } from '@/modules/property-reviews';
import { type RealEstateWithVotesPublic } from '@/modules/real-estates';

const getFailedImagesMessage = (count: number, action: 'subir' | 'eliminar') =>
  count === 1 ? `1 foto no se pudo ${action}.` : `${count} fotos no se pudieron ${action}.`;

const countRejected = (results: PromiseSettledResult<unknown>[]) =>
  results.filter((result) => result.status === 'rejected').length;

const ignoreShownError = () => null;

export const useCreateOrUpdateReviewForm = (props: UseCreateOrUpdateReviewFormProps) => {
  const { defaultValues, isUpdate = false } = props;
  const { isAuthenticated } = useAuthContext();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [openRealEstateModal, setOpenRealEstateModal] = useState(false);
  const { id: reviewId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [isPreparingImages, setIsPreparingImages] = useState(false);
  // Cubre todo el envío, fotos incluidas. No alcanza con formState.isSubmitting:
  // reset() lo vuelve a false. El ref frena un segundo clic antes del re-render.
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const isMountedRef = useRef(false);
  const loadedReviewIdRef = useRef<string | null>(null);

  const form = useForm<FormReviewSchema, undefined, FormReviewSchema>({
    defaultValues: getDefaultValues(defaultValues),
    resolver: zodResolver(formReviewSchema),
  });

  const { control, reset, formState, watch, setValue } = form;
  const { isDirty } = formState;
  const [address_text, osmId, osm_type, real_estate_name, propertyType, apartmentNumber] = useWatch(
    {
      control,
      name: [
        'address_text',
        'osm_id',
        'osm_type',
        'real_estate_name',
        'property_type',
        'apartment_number',
      ],
    }
  );
  const debouncedApartmentNumber = useDebounce(apartmentNumber, 500);
  const { data: existingReview } = useCheckUserReviewForAddress({
    osmId: osmId ? getAddressOsmId({ osm_id: osmId, osm_type }) : undefined,
    propertyType,
    apartmentNumber: debouncedApartmentNumber,
  });
  const { fields, append, remove, replace } = useFieldArray<FormReviewSchema, 'review_rooms'>({
    control,
    name: 'review_rooms',
  });
  const { mutateAsync: mutationCreate } = useCreateReview();
  const { mutateAsync: mutationUpdate } = useUpdateReview();
  const { mutateAsync: uploadReviewImage } = useUploadReviewImage();
  const { mutateAsync: deleteReviewImage } = useDeleteReviewImage();

  /** Sube las fotos y devuelve cuántas fallaron: un fallo no anula la reseña ya guardada. */
  const uploadImages = async (reviewId: string, images: File[]) =>
    countRejected(
      await Promise.allSettled(images.map((file) => uploadReviewImage({ reviewId, file })))
    );

  const deleteImages = async (reviewId: string, imageIds: string[]) =>
    countRejected(
      await Promise.allSettled(imageIds.map((imageId) => deleteReviewImage({ imageId, reviewId })))
    );

  const handleClearAddress = () => {
    setValue('address_text', '', { shouldDirty: true });

    setOpen(false);
  };

  const onSelectAddress = (item: NominatimEntity) => {
    setValue('address_text', item.display_name, {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('osm_id', String(item.osm_id), {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('osm_type', String(item.osm_type), {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('latitude', String(item.lat), {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('longitude', String(item.lon), {
      shouldDirty: true,
      shouldValidate: true,
    });

    setOpen(false);
  };

  /** Una sola vez, al terminar con todas las fotos. */
  const refreshReview = () =>
    queryClient.invalidateQueries({ queryKey: [REVIEW_KEYS.getReviewById] });

  /** Devuelve si se guardó. */
  const handleUpdateReview = async (
    formData: ReturnType<typeof formatDataToBackend>,
    selectedImages: File[],
    removedImageIds: string[],
    loadingToast: string | number
  ) => {
    if (!defaultValues?.id) return false;

    const response = await mutationUpdate({
      reviewId: defaultValues.id,
      updateData: formData,
    }).catch(ignoreShownError);

    if (!response?.success) {
      toast.dismiss(loadingToast);

      if (!response) return false;

      toast.error('Error inesperado', {
        description: response.message,
      });

      return false;
    }

    const updatedReviewId = response.data?.id ?? defaultValues.id;

    // Primero se elimina, para liberar lugar dentro del máximo de fotos.
    const failedDeletions = await deleteImages(updatedReviewId, removedImageIds);
    const failedUploads = await uploadImages(updatedReviewId, selectedImages);
    void refreshReview();
    const warnings = [
      failedDeletions > 0 ? getFailedImagesMessage(failedDeletions, 'eliminar') : '',
      failedUploads > 0 ? getFailedImagesMessage(failedUploads, 'subir') : '',
    ].filter(Boolean);

    toast.dismiss(loadingToast);

    toast.success('Reseña actualizada', {
      description:
        warnings.length > 0
          ? `Los cambios se guardaron, pero ${warnings.join(' ')}`
          : 'Cambios guardados correctamente.',
    });

    // replace: "volver" desde el detalle no debe reabrir la edición ya guardada.
    if (isMountedRef.current) {
      router.replace(PagesUrls.REVIEW_DETAILS.replace(':id', updatedReviewId));
    }

    return true;
  };

  /** Devuelve si se guardó. */
  const handleCreateReview = async (
    formData: ReturnType<typeof formatDataToBackend>,
    selectedImages: File[],
    loadingToast: string | number
  ) => {
    const response = await mutationCreate(formData).catch(ignoreShownError);

    if (!response?.success || !response.data?.id) {
      toast.dismiss(loadingToast);

      if (!response) return false;

      toast.error('Error inesperado', {
        description: response.message || 'No se pudo crear la reseña. Inténtalo de nuevo.',
      });

      return false;
    }

    const createdReviewId = response.data.id;

    const failedUploads = await uploadImages(createdReviewId, selectedImages);
    void refreshReview();

    toast.dismiss(loadingToast);

    toast.success('¡Reseña publicada!', {
      description:
        failedUploads > 0
          ? `Tu reseña fue publicada, pero ${getFailedImagesMessage(failedUploads, 'subir')} Podés reintentar editándola.`
          : 'Tu experiencia ha sido compartida con la comunidad',
    });

    if (isMountedRef.current) {
      router.push(PagesUrls.REVIEW_DETAILS.replace(':id', createdReviewId));
    }

    return true;
  };

  const onSubmit = async (formData: FormReviewSchema) => {
    if (isSavingRef.current || isPreparingImages) return;

    if (!defaultValues?.is_mine && isUpdate) {
      toast.error('No tienes permisos para editar esta reseña');

      router.push(PagesUrls.HOME);

      return;
    }

    const loadingToast = toast.loading(
      isUpdate ? 'Actualizando tu reseña...' : 'Publicando tu reseña...',
      {
        id: `${isUpdate ? 'update' : 'create'}-review`,
      }
    );

    const data = formatDataToBackend(formData);

    const selectedImages = formData.images ?? [];
    let isSaved = false;

    isSavingRef.current = true;
    setIsSaving(true);

    try {
      if (isUpdate) {
        isSaved = await handleUpdateReview(
          data,
          selectedImages,
          formData.removed_image_ids ?? [],
          loadingToast
        );

        return;
      }

      isSaved = await handleCreateReview(data, selectedImages, loadingToast);
    } catch {
      toast.dismiss(loadingToast);

      toast.error('Error inesperado', {
        description: 'Algo falló al guardar tu reseña. Revisá si se guardó antes de reintentar.',
      });
    } finally {
      // Si se guardó, sigue bloqueado hasta que la navegación desmonte el formulario.
      if (!isSaved) {
        isSavingRef.current = false;
        setIsSaving(false);
      }
    }
  };

  const handleClearRealEstate = () => {
    setValue('real_estate_id', '', { shouldDirty: true });

    setValue('real_estate_name', '', { shouldDirty: true });

    setOpenRealEstateModal(false);
  };

  const onSelectRealEstate = (item: RealEstateWithVotesPublic) => {
    setValue('real_estate_id', item.id ?? '', {
      shouldDirty: true,
      shouldValidate: true,
    });

    setValue('real_estate_name', String(item.name), {
      shouldDirty: true,
      shouldValidate: true,
    });

    setOpenRealEstateModal(false);
  };

  useEffect(() => {
    if (defaultValues && !defaultValues.is_mine) {
      globalThis.location.href = PagesUrls.HOME;

      const timer = setTimeout(() => {
        toast.error('No tienes permisos para editar esta reseña');
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [defaultValues, router]);

  // Si la persona se fue durante la subida, al terminar no hay que traerla de vuelta.
  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // La reseña se vuelve a pedir al guardar o al volver a la pestaña (p. ej. tras el
  // selector de fotos del celular): eso no debe pisar lo que la persona está editando.
  const syncFormWithReview = useEffectEvent((review: ReviewPublicWithRelations) => {
    const isFirstLoad = loadedReviewIdRef.current !== review.id;
    if (!isFirstLoad && (isDirty || isPreparingImages || isSavingRef.current)) return;

    loadedReviewIdRef.current = review.id;
    reset(getDefaultValues(review), {
      keepDirty: false,
    });
  });

  useEffect(() => {
    if (defaultValues) syncFormWithReview(defaultValues);
  }, [defaultValues]);

  useEffect(() => {
    if (!isAuthenticated || !existingReview) return;

    if (isSavingRef.current) return;

    if (reviewId && existingReview.id === reviewId) return;

    toast.warning('Ya has reseñado esta propiedad', {
      id: 'existing-review',
      description: 'Puedes editar tu reseña existente desde tu perfil.',
      action: {
        label: 'Ir a la reseña',
        onClick: () => {
          globalThis.location.href = PagesUrls.REVIEW_DETAILS.replace(':id', existingReview.id);
        },
      },
    });
  }, [existingReview, isAuthenticated, reviewId, router]);

  return {
    ...form,
    onSubmit,
    errors: formState.errors,
    router,
    isSubmitting: isSaving,
    isPreparingImages,
    setIsPreparingImages,
    form,
    fields,
    append,
    remove,
    replace,
    isOwner: defaultValues?.is_mine ?? false,
    existingImages: defaultValues?.review_images,
    watch,
    isSubmitDisabled:
      isSaving ||
      isPreparingImages ||
      Boolean(existingReview && defaultValues && !form.formState.isValid),
    open,
    setOpen,
    queryValue: address_text,
    queryValueRealEstate: real_estate_name,
    handleClearAddress,
    onSelectAddress,
    openRealEstateModal,
    setOpenRealEstateModal,
    handleClearRealEstate,
    onSelectRealEstate,
  };
};
