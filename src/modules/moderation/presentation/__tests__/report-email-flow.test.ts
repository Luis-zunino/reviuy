import { captureException, flush } from '@sentry/nextjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_TERMS_VERSION } from '@/constants/legal-terms.constant';
import {
  reportRealEstateAction,
  reportRealEstateReviewAction,
  reportReviewAction,
} from '../report.actions';

/**
 * Flujo completo: server action → caso de uso → RPC → email.
 * Solo se simulan los bordes: Supabase, Redis, Sentry, `after` y la red hacia Resend.
 */
const { afterTasks, rpc, maybeSingle } = vi.hoisted(() => ({
  afterTasks: [] as Array<() => Promise<void>>,
  rpc: vi.fn(),
  maybeSingle: vi.fn(),
}));

vi.mock('next/server', () => ({ after: (task: () => Promise<void>) => afterTasks.push(task) }));
vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn(), flush: vi.fn() }));
vi.mock('@/lib/redis', () => ({ withRateLimit: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      getUser: async () => ({
        data: {
          user: {
            id: 'user-1',
            email: 'user@reviuy.qa',
            app_metadata: { terms_version: CURRENT_TERMS_VERSION },
          },
        },
      }),
    },
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  }),
}));

const ID = '550e8400-e29b-41d4-a716-446655440000';
const mockFetch = vi.fn();
const resendResponse = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const runAfterTasks = () => Promise.all(afterTasks.map((task) => task()));
const sentPayload = () => JSON.parse(mockFetch.mock.calls[0][1].body);

describe.each([
  ['reseña', reportReviewAction, 'report_review', { review_id: ID }],
  ['inmobiliaria', reportRealEstateAction, 'report_real_estate', { real_estate_id: ID }],
  [
    'reseña de inmobiliaria',
    reportRealEstateReviewAction,
    'report_real_estate_review',
    { review_id: ID },
  ],
] as const)('flujo de reporte: %s', (_name, action, rpcName, target) => {
  beforeEach(() => {
    vi.clearAllMocks();
    afterTasks.length = 0;
    rpc.mockResolvedValue({ data: { success: true, message: 'Reporte enviado' }, error: null });
    maybeSingle.mockResolvedValue({ data: { name: 'Inmobiliaria Test' }, error: null });
    mockFetch.mockReset().mockImplementation(async () => resendResponse({ id: 'email-1' }));
    vi.stubGlobal('fetch', mockFetch);
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('FROM_EMAIL', 'no-reply@reviuy.qa');
    vi.stubEnv('CONTACT_EMAIL', 'moderacion@reviuy.qa');
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('guarda una vez y envía un único email al equipo', async () => {
    const result = await action({ ...target, reason: 'spam', description: 'Contenido engañoso' });
    await runAfterTasks();

    expect(result.success).toBe(true);
    expect(rpc).toHaveBeenCalledExactlyOnceWith(rpcName, expect.any(Object));
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(sentPayload()).toMatchObject({
      to: ['moderacion@reviuy.qa'],
      reply_to: 'user@reviuy.qa',
      subject: expect.stringContaining(ID),
      html: expect.stringContaining('Contenido engañoso'),
    });
    expect(captureException).not.toHaveBeenCalled();
  });

  it('responde aunque Resend quede colgado', async () => {
    mockFetch.mockReturnValue(new Promise(() => {}));

    const result = await action({ ...target, reason: 'spam' });
    void runAfterTasks();

    expect(result.success).toBe(true);
    await vi.waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
  });

  it('mantiene el éxito e informa un Error a Sentry si Resend rechaza el email', async () => {
    mockFetch.mockImplementation(async () =>
      resendResponse({ name: 'validation_error', message: 'Invalid from', statusCode: 422 }, 422)
    );

    const result = await action({ ...target, reason: 'spam' });
    await runAfterTasks();

    expect(result.success).toBe(true);
    const [error] = vi.mocked(captureException).mock.calls[0];
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ message: 'Resend (validation_error): Invalid from' });
    expect(flush).toHaveBeenCalledTimes(1);
  });

  it('no envía email si la base rechaza el reporte', async () => {
    rpc.mockResolvedValue({ data: { success: false, error: 'Ya has reportado' }, error: null });

    const result = await action({ ...target, reason: 'spam' });
    await runAfterTasks();

    expect(result).toMatchObject({ success: false, error: 'Ya has reportado' });
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('flujo de reporte: asunto', () => {
  it('queda en una sola línea aunque el nombre guardado tenga saltos', async () => {
    afterTasks.length = 0;
    rpc.mockResolvedValue({ data: { success: true }, error: null });
    maybeSingle.mockResolvedValue({ data: { name: 'Inmo\r\nTest' }, error: null });
    mockFetch.mockReset().mockResolvedValue(resendResponse({ id: 'email-1' }));
    vi.stubGlobal('fetch', mockFetch);
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('FROM_EMAIL', 'no-reply@reviuy.qa');
    vi.stubEnv('CONTACT_EMAIL', 'moderacion@reviuy.qa');

    await reportRealEstateAction({ real_estate_id: ID, reason: 'fraud' });
    await runAfterTasks();

    expect(sentPayload().subject).toBe(`Se ha reportado a: Inmo Test (${ID})`);
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
});
