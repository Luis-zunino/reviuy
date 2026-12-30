import { describe, expect, it } from 'vitest';
import { AppError } from '@/lib/errors';
import { callAction } from '../call-action.util';

describe('callAction', () => {
  it.each([{ success: true }, null, undefined, 'ok'])('returns the result: %o', async (value) => {
    await expect(callAction(async () => value)).resolves.toEqual(value);
  });

  it('throws the error returned by the action', async () => {
    const promise = callAction(async () => ({
      actionError: { code: 'RATE_LIMIT', message: 'Esperá un minuto' },
    }));

    await expect(promise).rejects.toBeInstanceOf(AppError);
    await expect(promise).rejects.toMatchObject({
      code: 'RATE_LIMIT',
      message: 'Esperá un minuto',
    });
  });

  it('hides the technical message of unexpected errors and keeps it as cause', async () => {
    const original = new TypeError('Failed to fetch');
    const fail = async () => {
      throw original;
    };

    await expect(callAction(fail)).rejects.toMatchObject({
      message: 'Ha ocurrido un error inesperado',
      cause: original,
    });
    await expect(callAction(fail, 'No se pudo entrar')).rejects.toThrow('No se pudo entrar');
  });

  it('lets redirects through', async () => {
    const redirect = new Error('NEXT_REDIRECT');

    await expect(
      callAction(async () => {
        throw redirect;
      })
    ).rejects.toBe(redirect);
  });
});
