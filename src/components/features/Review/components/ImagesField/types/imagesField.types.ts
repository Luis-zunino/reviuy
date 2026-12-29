import type { UseFormReturn } from 'react-hook-form';
import type { ReviewImage } from '@/modules/property-reviews';
import type { FormReviewSchema } from '@/schemas/review.schema';

export interface ImagesFieldProps {
  form: UseFormReturn<FormReviewSchema, undefined, FormReviewSchema>;
  /** Fotos ya publicadas (solo al editar). */
  existingImages?: ReviewImage[];
  /**
   * Hay fotos comprimiéndose. Vive en el formulario, no acá, porque debe bloquear
   * "Guardar" aunque se cambie de paso y este componente se desmonte.
   */
  isPreparing: boolean;
  /** Guardando: una foto agregada ahora ya no se subiría. */
  isSaving: boolean;
  setIsPreparing: (isPreparing: boolean) => void;
}
