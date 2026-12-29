import { USER_KEYS } from '@/constants/query-keys.constant';
import { toggleFavoriteRealEstateAction } from '@/modules/real-estates/presentation';
import { useToggleFavorite } from '@/shared/api';
import type { ToggleFavoriteRealEstateRequest } from './types';

export const useToggleFavoriteRealEstate = () =>
  useToggleFavorite<ToggleFavoriteRealEstateRequest>(
    ({ realEstateId }) => toggleFavoriteRealEstateAction(realEstateId),
    [[USER_KEYS.currentUserSummary], ['isFavorite']]
  );
