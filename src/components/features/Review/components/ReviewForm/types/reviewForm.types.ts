import type {
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFieldArrayReplace,
  UseFormHandleSubmit,
  UseFormReturn,
} from 'react-hook-form';
import { Dispatch, SetStateAction } from 'react';
import { FormReviewSchema } from '@/schemas/review.schema';
import { type NominatimEntity } from '@/modules/addresses';
import { type ReviewImage } from '@/modules/property-reviews';
import { type RealEstateWithVotesPublic } from '@/modules/real-estates';

export interface ReviewFormProps {
  isLoading?: boolean;
  /** No se pudo cargar la reseña a editar. */
  isError?: boolean;
  /** Guardando: se bloquea la edición, porque los cambios ya no se enviarían. */
  isSubmitting: boolean;
  existingImages?: ReviewImage[];
  isPreparingImages: boolean;
  setIsPreparingImages: Dispatch<SetStateAction<boolean>>;
  fields: FieldArrayWithId<FormReviewSchema, 'review_rooms', 'id'>[];
  replace: UseFieldArrayReplace<FormReviewSchema, 'review_rooms'>;
  form: UseFormReturn<FormReviewSchema, undefined, FormReviewSchema>;
  handleSubmit: UseFormHandleSubmit<FormReviewSchema, FormReviewSchema>;
  onSubmit: (data: FormReviewSchema) => void;
  append: UseFieldArrayAppend<FormReviewSchema, 'review_rooms'>;
  remove: UseFieldArrayRemove;
  isSubmitDisabled?: boolean;
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  queryValue: string;
  handleClearAddress: () => void;
  onSelectAddress: (item: NominatimEntity) => void;
  openRealEstateModal: boolean;
  setOpenRealEstateModal: Dispatch<SetStateAction<boolean>>;
  handleClearRealEstate: () => void;
  onSelectRealEstate: (item: RealEstateWithVotesPublic) => void;
  queryValueRealEstate?: string;
}
