import type {
  ReviewImageUploadTarget,
  UploadReviewImageInput,
  UploadReviewImageResult,
  DeleteReviewImageInput,
  DeleteReviewImageResult,
  GetReviewImagesInput,
  GetReviewImagesOutput,
} from '../contracts/property-review.types';

export interface ReviewImageRepository {
  getUploadTarget(input: { reviewId: string }): Promise<ReviewImageUploadTarget>;
  upload(input: UploadReviewImageInput): Promise<UploadReviewImageResult>;
  delete(input: DeleteReviewImageInput): Promise<DeleteReviewImageResult>;
  getByReviewId(input: GetReviewImagesInput): Promise<GetReviewImagesOutput>;
}
