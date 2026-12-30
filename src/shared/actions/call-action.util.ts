import { AppError, ErrorMessages } from '@/lib/errors';
import type { ActionFailure } from './action-failure.types';

const isActionFailure = (result: unknown): result is ActionFailure =>
  typeof result === 'object' && result !== null && 'actionError' in result;

const isRedirect = (error: unknown) =>
  error instanceof Error && error.message.includes('NEXT_REDIRECT');

/**
 * Llama a una server action desde el cliente y lanza sus errores con un mensaje apto para
 * mostrar: el que devolvió la acción o, si la falla fue inesperada, `fallbackMessage`
 * (el error original trae un texto en inglés de Next.js o del navegador).
 */
export const callAction = async <TData>(
  action: () => Promise<TData | ActionFailure>,
  fallbackMessage: string = ErrorMessages.UNKNOWN_ERROR
): Promise<TData> => {
  let result: TData | ActionFailure;

  try {
    result = await action();
  } catch (error) {
    if (isRedirect(error)) throw error;
    throw new Error(fallbackMessage, { cause: error });
  }

  if (isActionFailure(result)) {
    throw new AppError(result.actionError.code, result.actionError.message);
  }

  return result;
};
