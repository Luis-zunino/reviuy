import type { UseFormReturn } from 'react-hook-form';
import { Dispatch, SetStateAction } from 'react';
import { FormReviewSchema } from '@/schemas/review.schema';
import { type NominatimEntity } from '@/modules/addresses';
import { type ReviewImage } from '@/modules/property-reviews';

export interface FirstFormProps {
  existingImages?: ReviewImage[];
  isPreparingImages: boolean;
  isSaving: boolean;
  setIsPreparingImages: Dispatch<SetStateAction<boolean>>;
  form: UseFormReturn<FormReviewSchema, undefined, FormReviewSchema>;
  open: boolean;
  queryValue: string;
  setOpen: Dispatch<SetStateAction<boolean>>;
  handleClear: () => void;
  onSelectAddress: (item: NominatimEntity) => void;
}
