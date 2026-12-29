// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useViewAddressReviews } from '../useViewAddressReviews.hook';

const { push, warning, useGetReviewsByAddress } = vi.hoisted(() => ({
  push: vi.fn(),
  warning: vi.fn(),
  useGetReviewsByAddress: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useParams: () => ({ osmId: 'R1' }),
}));
vi.mock('sonner', () => ({ toast: { warning, error: vi.fn() } }));
vi.mock('@/components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ isAuthenticated: true }),
}));
vi.mock('@/modules/addresses/presentation', () => ({ useGetAddressInfo: () => ({}) }));
vi.mock('@/modules/property-reviews', () => ({ useGetReviewsByAddress }));

const createWith = (review: { property_type: string | null; is_mine: boolean }) => {
  useGetReviewsByAddress.mockReturnValue({ data: [{ rating: 4, ...review }] });
  renderHook(() => useViewAddressReviews()).result.current.handleCreateReview();
};

describe('useViewAddressReviews — handleCreateReview', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(['house', 'room'])('bloquea si ya tiene una reseña propia de tipo %s', (type) => {
    createWith({ property_type: type, is_mine: true });

    expect(warning).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });

  it('permite reseñar otro apartamento del mismo edificio', () => {
    createWith({ property_type: 'apartment', is_mine: true });

    expect(warning).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith('/review/create');
  });

  it('ignora las reseñas de otros usuarios', () => {
    createWith({ property_type: 'house', is_mine: false });

    expect(push).toHaveBeenCalledWith('/review/create');
  });
});
