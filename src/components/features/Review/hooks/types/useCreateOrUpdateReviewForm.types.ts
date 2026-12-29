import { ReviewPublicWithRelations } from '@/modules/property-reviews';

export interface UseCreateOrUpdateReviewFormProps {
  defaultValues?: ReviewPublicWithRelations | null;
  /** Explícito: `defaultValues` también está vacío mientras carga o si falla la carga. */
  isUpdate?: boolean;
}
