import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createReportRealEstateReviewUseCase } from '../report-real-estate-review.use-case';
import type { ModerationCommandRepository, ReportActionResponse } from '../../../domain';

vi.mock('@/shared/auth/assert-authenticated.util', () => ({
  assertAuthenticated: vi.fn(async (fn: () => Promise<string | null>) => {
    const result = await fn();
    if (result === null || result === undefined)
      throw Object.assign(new Error('No autorizado'), { code: 'UNAUTHORIZED' });
    return result;
  }),
}));

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn(), flush: vi.fn() }));
vi.mock('next/server', () => ({ after: vi.fn() }));

describe('createReportRealEstateReviewUseCase', () => {
  const validInput = { review_id: '550e8400-e29b-41d4-a716-446655440000', reason: 'spam' };

  it('rejects when user is not authenticated', async () => {
    const useCase = createReportRealEstateReviewUseCase({
      notifier: { notify: vi.fn() },
      getCurrentUserId: vi.fn().mockResolvedValue(null),
      rateLimit: vi.fn(),
      repository: {
        reportReview: vi.fn(),
        reportRealEstate: vi.fn(),
        reportRealEstateReview: vi.fn(),
      },
    });

    await expect(useCase(validInput)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('rejects when rate limit throws', async () => {
    const useCase = createReportRealEstateReviewUseCase({
      notifier: { notify: vi.fn() },
      getCurrentUserId: vi.fn().mockResolvedValue('user-1'),
      rateLimit: vi.fn().mockRejectedValue(new Error('Rate limit')),
      repository: {
        reportReview: vi.fn(),
        reportRealEstate: vi.fn(),
        reportRealEstateReview: vi.fn(),
      },
    });

    await expect(useCase(validInput)).rejects.toThrow('Rate limit');
  });

  it('throws ZodError on invalid input', async () => {
    const useCase = createReportRealEstateReviewUseCase({
      notifier: { notify: vi.fn() },
      getCurrentUserId: vi.fn().mockResolvedValue('user-1'),
      rateLimit: vi.fn().mockResolvedValue(undefined),
      repository: {
        reportReview: vi.fn(),
        reportRealEstate: vi.fn(),
        reportRealEstateReview: vi.fn(),
      },
    });

    await expect(useCase({ review_id: 'bad', reason: '' })).rejects.toBeInstanceOf(z.ZodError);
  });

  it('validates payload and delegates to repository', async () => {
    const expected: ReportActionResponse = { success: true, message: 'Reporte enviado' };
    const repository: ModerationCommandRepository = {
      reportReview: vi.fn(),
      reportRealEstate: vi.fn(),
      reportRealEstateReview: vi.fn().mockResolvedValue(expected),
    };
    const rateLimit = vi.fn().mockResolvedValue(undefined);

    const useCase = createReportRealEstateReviewUseCase({
      notifier: { notify: vi.fn() },
      getCurrentUserId: vi.fn().mockResolvedValue('user-1'),
      rateLimit,
      repository,
    });

    await expect(useCase(validInput)).resolves.toEqual(expected);
    expect(rateLimit).toHaveBeenCalledWith('report-real-estate-review:user-1', 'sensitive');
    expect(repository.reportRealEstateReview).toHaveBeenCalledWith(validInput);
  });

  it('rejects when repository throws', async () => {
    const repository: ModerationCommandRepository = {
      reportReview: vi.fn(),
      reportRealEstate: vi.fn(),
      reportRealEstateReview: vi.fn().mockRejectedValue(new Error('DB error')),
    };

    const useCase = createReportRealEstateReviewUseCase({
      notifier: { notify: vi.fn() },
      getCurrentUserId: vi.fn().mockResolvedValue('user-1'),
      rateLimit: vi.fn().mockResolvedValue(undefined),
      repository,
    });

    await expect(useCase(validInput)).rejects.toThrow('DB error');
  });
});
