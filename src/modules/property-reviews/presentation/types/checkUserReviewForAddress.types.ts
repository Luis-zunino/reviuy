export interface CheckUserReviewForAddressParams {
  osmId?: string;
  propertyType?: string | null;
  apartmentNumber?: string | null;
}

export interface CheckUserReviewForAddressResponse {
  id: string;
}
