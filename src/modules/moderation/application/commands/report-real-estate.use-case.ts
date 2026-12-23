import { z } from 'zod';
import { assertAuthenticated } from '@/shared/auth/assert-authenticated.util';
import type { UseCaseHandler } from '@/shared/kernel/contracts/use-case.contract';
import { reportRealEstateApiSchema, REPORT_MESSAGE_MAX_LENGTH } from '@/schemas/api-request.schema';
import type { ReportActionResponse } from '../../domain';
import { ModerationCommandBase } from './interfaces';
import { notifyStoredReport } from './notify-stored-report';

const reportRealEstateActionSchema = reportRealEstateApiSchema
  .omit({ realEstateName: true, message: true })
  .extend({
    real_estate_id: z.string().uuid('El identificador de inmobiliaria no es valido'),
    description: z
      .string()
      .trim()
      .max(
        REPORT_MESSAGE_MAX_LENGTH,
        `El mensaje no puede superar ${REPORT_MESSAGE_MAX_LENGTH} caracteres`
      )
      .optional(),
  });

export const createReportRealEstateUseCase = (
  dependencies: ModerationCommandBase
): UseCaseHandler<unknown, ReportActionResponse> => {
  return async (input) => {
    const userId = await assertAuthenticated(dependencies.getCurrentUserId);

    await dependencies.rateLimit(`report-real-estate:${userId}`, 'sensitive');

    const payload = reportRealEstateActionSchema.parse(input);

    const result = await dependencies.repository.reportRealEstate(payload);

    await notifyStoredReport(dependencies.notifier, result, {
      type: 'real-estate',
      targetId: payload.real_estate_id,
      reason: payload.reason,
      description: payload.description,
    });

    return result;
  };
};
