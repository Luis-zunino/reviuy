import { beforeEach, describe, expect, it, vi } from 'vitest';
import { captureException, flush } from '@sentry/nextjs';
import { createReportRealEstateReviewUseCase } from '../report-real-estate-review.use-case';
import { createReportRealEstateUseCase } from '../report-real-estate.use-case';
import { createReportReviewUseCase } from '../report-review.use-case';

const afterTasks = vi.hoisted((): Array<() => Promise<void>> => []);
vi.mock('next/server', () => ({ after: (task: () => Promise<void>) => afterTasks.push(task) }));
vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn(), flush: vi.fn() }));

// Next ejecuta estas tareas una vez enviada la respuesta.
const runAfterTasks = () => Promise.all(afterTasks.map((task) => task()));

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
    afterTasks.length = 0;
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('guarda una sola vez, consume un solo cupo y avisa después de guardar', async () => {
    const { store, notify, rateLimit, dependencies } = setup();

    await createUseCase(dependencies)({ ...target, reason: 'spam', description: 'Detalle' });
    await runAfterTasks();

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
    await runAfterTasks();

    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('no avisa si la base rechaza el reporte', async () => {
    const rejected = { success: false, message: 'Ya has reportado' };
    const { notify, dependencies } = setup(rejected);

    await expect(createUseCase(dependencies)({ ...target, reason: 'spam' })).resolves.toEqual(
      rejected
    );
    expect(afterTasks).toHaveLength(0);
    expect(notify).not.toHaveBeenCalled();
  });

  it('responde sin esperar el email', async () => {
    const { notify, dependencies } = setup();

    await expect(createUseCase(dependencies)({ ...target, reason: 'spam' })).resolves.toEqual(
      stored
    );

    expect(afterTasks).toHaveLength(1);
    expect(notify).not.toHaveBeenCalled();
  });

  it('informa a Sentry y espera el envío del evento si el email falla', async () => {
    const { notify, dependencies } = setup();
    const error = new Error('Resend caído');
    notify.mockRejectedValue(error);

    await createUseCase(dependencies)({ ...target, reason: 'spam' });
    await expect(runAfterTasks()).resolves.toBeDefined();

    expect(captureException).toHaveBeenCalledExactlyOnceWith(error, expect.any(Object));
    expect(flush).toHaveBeenCalledAfter(vi.mocked(captureException));
  });
});
