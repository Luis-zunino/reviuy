import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getHomeHighlights } from '../getHomeHighlights.server';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('server-only', () => ({}));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc }) }));

const respond = (response: { data: unknown; error: unknown }) => {
  const builder = Object.assign(Promise.resolve(response), {
    abortSignal: () => builder,
    single: () => builder,
  }) as Promise<unknown> & { abortSignal: () => unknown; single: () => unknown };
  return builder;
};

describe('getHomeHighlights', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('junta estadísticas, reseñas y barrios', async () => {
    rpc.mockImplementation((name: string) =>
      respond({
        data:
          name === 'get_home_stats'
            ? { review_count: 1, address_count: 1, real_estate_count: 0 }
            : [],
        error: null,
      })
    );

    await expect(getHomeHighlights()).resolves.toEqual({
      stats: { reviewCount: 1, addressCount: 1, realEstateCount: 0 },
      featuredReviews: [],
      topZones: [],
    });
  });

  it('devuelve null si la base falla, para que la home no se caiga', async () => {
    rpc.mockImplementation(() =>
      respond({ data: null, error: { code: 'XX000', message: 'sin conexión' } })
    );

    await expect(getHomeHighlights()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalled();
  });
});
