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
    vi.unstubAllEnvs();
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

  it('si falla una consulta conserva las demás', async () => {
    rpc.mockImplementation((name: string) =>
      name === 'get_top_review_zones'
        ? respond({ data: null, error: { code: '57014', message: 'timeout' } })
        : respond({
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
    expect(console.error).toHaveBeenCalledOnce();
  });

  describe('si la base no responde', () => {
    beforeEach(() => {
      rpc.mockImplementation(() =>
        respond({ data: null, error: { code: 'XX000', message: 'sin conexión' } })
      );
    });

    it('en producción lanza el error, para no cachear la home vacía', async () => {
      vi.stubEnv('NODE_ENV', 'production');

      await expect(getHomeHighlights()).rejects.toThrow();
    });

    it('en el build devuelve null, para no romperlo', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('NEXT_PHASE', 'phase-production-build');

      await expect(getHomeHighlights()).resolves.toBeNull();
      expect(console.error).toHaveBeenCalled();
    });

    it('en desarrollo devuelve null', async () => {
      vi.stubEnv('NODE_ENV', 'development');

      await expect(getHomeHighlights()).resolves.toBeNull();
    });
  });
});
