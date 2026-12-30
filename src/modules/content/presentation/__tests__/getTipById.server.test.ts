import { describe, expect, it, vi } from 'vitest';
import { tips } from '../../data/tips.data';
import { tipContents } from '../../data/tips.mock';
import { getTipById } from '../getTipById.server';

vi.mock('server-only', () => ({}));

describe('getTipById', () => {
  it('une los datos del listado con el contenido', () => {
    const tip = getTipById(tips[0].id);

    expect(tip).toMatchObject(tips[0]);
    expect(tip?.content.length).toBeGreaterThan(0);
  });

  it('devuelve undefined si el tip no existe', () => {
    expect(getTipById('no-existe')).toBeUndefined();
  });

  it('cada tip del listado tiene su contenido y viceversa', () => {
    expect(tipContents.map(({ id }) => id)).toEqual(tips.map(({ id }) => id));
  });
});
