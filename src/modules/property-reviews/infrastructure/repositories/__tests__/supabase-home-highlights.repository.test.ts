import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import type { Database } from '@/types/supabase';
import { SupabaseHomeHighlightsRepository } from '../supabase-home-highlights.repository';

const setup = (response: { data: unknown; error: unknown }) => {
  const builder = Object.assign(Promise.resolve(response), {
    abortSignal: vi.fn(),
    single: vi.fn(),
  });
  builder.abortSignal.mockReturnValue(builder);
  builder.single.mockReturnValue(builder);
  const rpc = vi.fn(() => builder);
  const client = { rpc } as unknown as SupabaseClient<Database>;
  return { rpc, repository: new SupabaseHomeHighlightsRepository(client) };
};

describe('SupabaseHomeHighlightsRepository', () => {
  it('getStats mapea los contadores', async () => {
    const { repository } = setup({
      data: { review_count: 5, address_count: 3, real_estate_count: 1 },
      error: null,
    });

    await expect(repository.getStats()).resolves.toEqual({
      reviewCount: 5,
      addressCount: 3,
      realEstateCount: 1,
    });
  });

  it('getFeaturedReviews une barrio y departamento, o deja null', async () => {
    const row = { id: 'r1', title: 'T', description: 'D', rating: 4, likes: 2 };
    const { repository, rpc } = setup({
      data: [
        { ...row, zone: 'Pocitos', region: 'Montevideo' },
        { ...row, zone: null, region: null },
      ],
      error: null,
    });

    await expect(repository.getFeaturedReviews({ limit: 6 })).resolves.toEqual([
      { ...row, location: 'Pocitos, Montevideo' },
      { ...row, location: null },
    ]);
    expect(rpc).toHaveBeenCalledWith('get_featured_reviews', { p_limit: 6 });
  });

  it('getTopZones mapea los barrios', async () => {
    const { repository, rpc } = setup({
      data: [
        {
          zone: 'Pocitos',
          region: 'Montevideo',
          review_count: 2,
          avg_zone_rating: null,
          latest_review_title: 'T',
        },
      ],
      error: null,
    });

    await expect(repository.getTopZones({ limit: 3 })).resolves.toEqual([
      {
        name: 'Pocitos',
        region: 'Montevideo',
        reviewCount: 2,
        avgZoneRating: null,
        latestReviewTitle: 'T',
      },
    ]);
    expect(rpc).toHaveBeenCalledWith('get_top_review_zones', { p_limit: 3 });
  });

  it.each(['getStats', 'getFeaturedReviews', 'getTopZones'] as const)(
    '%s propaga el error de la base',
    async (method) => {
      const { repository } = setup({ data: null, error: { code: 'XX000', message: 'boom' } });

      await expect(repository[method]({ limit: 1 })).rejects.toThrow();
    }
  );
});
