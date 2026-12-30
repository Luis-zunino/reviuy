import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CURRENT_TERMS_VERSION } from '@/constants/legal-terms.constant';

const read = (...path: string[]) => readFileSync(join(process.cwd(), ...path), 'utf8');

describe('terms enforcement', () => {
  it('the database requires the same version the app signs', () => {
    const migrations = readdirSync(join(process.cwd(), 'supabase/migrations')).sort();
    const versions = migrations.flatMap((file) =>
      Array.from(
        read('supabase/migrations', file).matchAll(
          /function public\.current_terms_version[\s\S]*?select '(v\d+)'/gi
        ),
        ([, version]) => version
      )
    );

    expect(versions.at(-1)).toBe(CURRENT_TERMS_VERSION);
  });

  it('every server action that writes content requires the current terms', () => {
    const files = readdirSync(join(process.cwd(), 'src/modules'), {
      recursive: true,
      encoding: 'utf8',
    }).filter((file) => file.endsWith('.actions.ts'));

    const missing = files.flatMap((file) =>
      read('src/modules', file)
        .split(/^export (?:async function|const) /m)
        .slice(1)
        // Borrar lo propio, leer y aceptar los términos no los exige.
        .filter((action) => !/^(delete|get|acceptTerms)/.test(action))
        .filter((action) => !action.includes('requireAcceptedTerms(user)'))
        .map((action) => /^\w+/.exec(action)?.[0])
    );

    expect(files.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});
