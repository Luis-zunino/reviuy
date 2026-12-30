import { describe, expect, it, vi } from 'vitest';
import { createError } from '@/lib/errors';

vi.mock('server-only', () => ({}));

const mockCreateSupabaseServerClient = vi.hoisted(() => vi.fn());

vi.mock('@/modules/profiles/application', () => ({
  createDeleteAccountUseCase: vi.fn(({ getCurrentUserId }) => {
    return async ({ lastSignInAt }: any) => {
      const userId = await getCurrentUserId();
      if (!userId) {
        throw createError('UNAUTHORIZED', 'No autenticado');
      }
      if (!lastSignInAt) {
        throw createError('UNAUTHORIZED', 'Sesión no válida');
      }
      return { success: true };
    };
  }),
}));
vi.mock('@/modules/profiles/infrastructure', () => ({
  SupabaseProfileCommandRepository: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: mockCreateSupabaseServerClient,
}));
vi.mock('@/lib/redis', () => ({
  withRateLimit: vi.fn(),
  RateLimitType: { SENSITIVE: 'sensitive' },
}));
describe('deleteAccountAction', () => {
  it('returns the success result from the use case', async () => {
    mockCreateSupabaseServerClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'user-1', last_sign_in_at: new Date().toISOString() } },
          error: null,
        }),
      },
    });

    const { deleteAccountAction } = await import('../delete-account.actions');

    const result = await deleteAccountAction();

    expect(result).toEqual({ success: true });
  });

  it('returns UNAUTHORIZED when no user returned from auth', async () => {
    mockCreateSupabaseServerClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('No user') }),
      },
    });

    const { deleteAccountAction } = await import('../delete-account.actions');

    await expect(deleteAccountAction()).resolves.toMatchObject({
      actionError: {
        code: 'UNAUTHORIZED',
      },
    });
  });
});
