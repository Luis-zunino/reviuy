import { beforeEach, describe, expect, it, vi } from 'vitest';
import { captureException } from '@sentry/nextjs';
import { createReportRealEstateReviewUseCase } from '../report-real-estate-review.use-case';
import { createReportRealEstateUseCase } from '../report-real-estate.use-case';
import { createReportReviewUseCase } from '../report-review.use-case';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

const ID = '550e8400-e29b-41d4-a716-446655440000';
const stored = { success: true, message: 'Reporte enviado' };

const setup = (result = stored) => {
  const store = vi.fn().mockResolvedValue(result);
  const notify = vi.fn().mockResolvedValue(undefined);
  const rateLimit = vi.fn().mockResolvedValue(undefined);
  return {
    store,
    notify,
    rateLimit,
    dependencies: {
      getCurrentUserId: async () => 'user-1',
      rateLimit,
      repository: { reportReview: store, reportRealEstate: store, reportRealEstateReview: store },
      notifier: { notify },
    },
  };
};

describe.each([
  ['review', createReportReviewUseCase, { review_id: ID }],
  ['real-estate', createReportRealEstateUseCase, { real_estate_id: ID }],
  ['real-estate-review', createReportRealEstateReviewUseCase, { review_id: ID }],
] as const)('aviso por email al reportar: %s', (type, createUseCase, target) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('guarda una sola vez, consume un solo cupo y avisa después de guardar', async () => {
    const { store, notify, rateLimit, dependencies } = setup();

    await createUseCase(dependencies)({ ...target, reason: 'spam', description: 'Detalle' });

    expect(store).toHaveBeenCalledTimes(1);
    expect(rateLimit).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledExactlyOnceWith({
      type,
      targetId: ID,
      reason: 'spam',
      description: 'Detalle',
    });
    expect(store.mock.invocationCallOrder[0]).toBeLessThan(notify.mock.invocationCallOrder[0]);
  });

  it('avisa también si el reporte no tiene descripción', async () => {
    const { notify, dependencies } = setup();

    await createUseCase(dependencies)({ ...target, reason: 'spam' });

    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('no avisa si la base rechaza el reporte', async () => {
    const rejected = { success: false, message: 'Ya has reportado' };
    const { notify, dependencies } = setup(rejected);

    await expect(createUseCase(dependencies)({ ...target, reason: 'spam' })).resolves.toEqual(
      rejected
    );
    expect(notify).not.toHaveBeenCalled();
  });

  it('mantiene el éxito e informa a Sentry si el email falla', async () => {
    const { notify, dependencies } = setup();
    const error = new Error('Resend caído');
    notify.mockRejectedValue(error);

    await expect(createUseCase(dependencies)({ ...target, reason: 'spam' })).resolves.toEqual(
      stored
    );
    expect(captureException).toHaveBeenCalledWith(error, expect.any(Object));
  });
});
