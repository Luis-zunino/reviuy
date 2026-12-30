import { ZodError } from 'zod';
import { createError, isAppError, type AppError } from '@/lib/errors';
import type { ActionFailure } from './action-failure.types';

const toExpectedError = (error: unknown): AppError | null => {
  if (error instanceof ZodError) {
    return createError('VALIDATION_ERROR', error.issues[0]?.message);
  }

  return isAppError(error) && error.statusCode < 500 ? error : null;
};

/**
 * Envuelve una server action para que los errores esperados lleguen al cliente con su
 * mensaje. Del otro lado se leen con `callAction` (`useAuthMutation` ya lo hace).
 *
 * Los inesperados (5xx, redirect, fallas de red) se vuelven a lanzar: Sentry los registra
 * y el cliente no ve detalles internos.
 */
export const withActionErrors =
  <TArgs extends unknown[], TData>(action: (...args: TArgs) => Promise<TData>) =>
  async (...args: TArgs): Promise<TData | ActionFailure> => {
    try {
      return await action(...args);
    } catch (error) {
      const expectedError = toExpectedError(error);
      if (!expectedError) throw error;

      return { actionError: { code: expectedError.code, message: expectedError.message } };
    }
  };
