import { z } from 'zod';
import { assertAuthenticated } from '@/shared/auth/assert-authenticated.util';
import type { UseCaseHandler } from '@/shared/kernel/contracts/use-case.contract';
import {
  reportRealEstateReviewApiSchema,
  REPORT_MESSAGE_MAX_LENGTH,
} from '@/schemas/api-request.schema';
import type { ReportActionResponse } from '../../domain';
import { ModerationCommandBase } from './interfaces';
import { notifyStoredReport } from './notify-stored-report';

const reportRealEstateReviewActionSchema = reportRealEstateReviewApiSchema
  .omit({ realEstateReviewUuid: true, message: true })
  .extend({
    review_id: z.string().uuid('El identificador de reseña no es valido'),
    description: z
      .string()
      .trim()
      .max(
        REPORT_MESSAGE_MAX_LENGTH,
        `El mensaje no puede superar ${REPORT_MESSAGE_MAX_LENGTH} caracteres`
      )
      .optional(),
  });

export const createReportRealEstateReviewUseCase = (
  dependencies: ModerationCommandBase
): UseCaseHandler<unknown, ReportActionResponse> => {
  return async (input) => {
    const userId = await assertAuthenticated(dependencies.getCurrentUserId);

    await dependencies.rateLimit(`report-real-estate-review:${userId}`, 'sensitive');

    const payload = reportRealEstateReviewActionSchema.parse(input);

    const result = await dependencies.repository.reportRealEstateReview(payload);

    await notifyStoredReport(dependencies.notifier, result, {
      type: 'real-estate-review',
      targetId: payload.review_id,
      reason: payload.reason,
      description: payload.description,
    });

    return result;
  };
};
