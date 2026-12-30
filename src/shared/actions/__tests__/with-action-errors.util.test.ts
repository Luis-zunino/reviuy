import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createError } from '@/lib/errors';
import { withActionErrors } from '../with-action-errors.util';

const failWith = (error: unknown) =>
  withActionErrors(async () => {
    throw error;
  })();

describe('withActionErrors', () => {
  it('returns the action result untouched and forwards its arguments', async () => {
    const action = withActionErrors(async (a: number, b: number) => ({ sum: a + b }));

    await expect(action(1, 2)).resolves.toEqual({ sum: 3 });
  });

  it('returns expected errors with their message', async () => {
    await expect(failWith(createError('FORBIDDEN', 'No es tuya'))).resolves.toEqual({
      actionError: { code: 'FORBIDDEN', message: 'No es tuya' },
    });
  });

  it('returns validation errors with the first issue message', async () => {
    const { error } = z.string().min(3, 'Muy corto').safeParse('a');

    await expect(failWith(error)).resolves.toEqual({
      actionError: { code: 'VALIDATION_ERROR', message: 'Muy corto' },
    });
  });

  it.each([
    ['database errors', createError('DATABASE_ERROR', 'relation "secret" does not exist')],
    ['unknown errors', new Error('connect ECONNREFUSED 10.0.0.1')],
    ['redirects', Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;push;/x' })],
  ])('rethrows %s', async (_label, error) => {
    await expect(failWith(error)).rejects.toBe(error);
  });
});

describe('server actions', () => {
  // Sin uso: se eliminan en la limpieza de código muerto.
  const unused = ['getReviewImagesAction', 'signOutServer'];
  const root = join(process.cwd(), 'src');
  const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__'))
    .map((file) => ({ file, source: readFileSync(join(root, file), 'utf8') }));
  const isActionsFile = (source: string) => /^['"]use server['"]/.test(source);

  const actions = sources
    .filter(({ source }) => isActionsFile(source))
    .flatMap(({ source }) =>
      Array.from(
        source.matchAll(/^export (?:async function|const) (\w+)(.*)$/gm),
        ([, name, rest]) => ({ name, isWrapped: rest.includes('withActionErrors(') })
      )
    )
    .filter(({ name }) => !unused.includes(name));

  it('are all wrapped, so their messages reach the user in production', () => {
    expect(actions.length).toBeGreaterThan(0);
    expect(actions.filter(({ isWrapped }) => !isWrapped)).toEqual([]);
  });

  it('are never called directly: a returned error would look like a success', () => {
    const importsAction = new RegExp(
      `import [^;]*\\b(${actions.map(({ name }) => name).join('|')})\\b[^;]* from`
    );
    const callers = sources.filter(
      ({ source }) => !isActionsFile(source) && importsAction.test(source)
    );

    expect(callers.length).toBeGreaterThan(0);
    expect(
      callers
        .filter(
          ({ source }) => !/\b(callAction|useAuthMutation|useToggleFavorite)[(<]/.test(source)
        )
        .map(({ file }) => file)
    ).toEqual([]);
  });
});
