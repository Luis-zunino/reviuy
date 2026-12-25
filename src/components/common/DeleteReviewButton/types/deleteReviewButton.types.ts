import { ReviewWithVotesPublic } from '@/modules/property-reviews';
import type { BaseButtonProps } from '../../types';

// Tipo que incluye los campos mínimos necesarios para eliminar una reseña
export type ReviewForDelete = {
  address_osm_id?: string | null;
  id: string;
  is_mine: boolean;
  title: string;
};

export interface DeleteReviewButtonProps extends BaseButtonProps {
  review: ReviewWithVotesPublic | ReviewForDelete;
}
