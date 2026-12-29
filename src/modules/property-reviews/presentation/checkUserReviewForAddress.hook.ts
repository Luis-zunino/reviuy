import { REVIEW_KEYS } from '@/constants/query-keys.constant';
import { allowsApartmentNumber } from '@/utils/allowsApartmentNumber.util';
import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { supabaseClient } from '@/lib/supabase/client';
import {
  createCheckUserReviewForAddressQuery,
  SupabasePropertyReviewReadRepository,
} from '@/modules/property-reviews';
import { CheckUserReviewForAddressParams, CheckUserReviewForAddressResponse } from './types';

const propertyReviewReadRepository = new SupabasePropertyReviewReadRepository(supabaseClient);
const checkUserReviewForAddress = createCheckUserReviewForAddressQuery({
  propertyReviewReadRepository,
});

export const useCheckUserReviewForAddress = (
  props: CheckUserReviewForAddressParams
): UseQueryResult<CheckUserReviewForAddressResponse | null> => {
  const propertyType = props.propertyType?.trim() || null;
  // Casas/habitaciones se validan solo por dirección; el apartamento no aplica.
  const apartmentNumber = allowsApartmentNumber(propertyType)
    ? props.apartmentNumber?.trim() || null
    : null;

  return useQuery({
    queryKey: [REVIEW_KEYS.checkUserReviewForAddress, props.osmId, propertyType, apartmentNumber],
    enabled: Boolean(props.osmId),
    queryFn: () =>
      checkUserReviewForAddress({
        osmId: props.osmId ?? '',
        propertyType,
        apartmentNumber,
      }),
  });
};
