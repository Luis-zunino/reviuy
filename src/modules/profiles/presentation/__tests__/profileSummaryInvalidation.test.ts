// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { USER_KEYS } from '@/constants/query-keys.constant';
import { useCreateReview } from '@/modules/property-reviews/presentation/createReview.hook';
import { useDeleteReview } from '@/modules/property-reviews/presentation/deleteReview.hook';
import { useUpdateReview } from '@/modules/property-reviews/presentation/updateReview.hook';
import { useToggleFavoriteReview } from '@/modules/property-reviews/presentation/useToggleFavoriteReview.hook';
import { useToggleFavoriteRealEstate } from '@/modules/real-estates/presentation/toggleFavoriteRealEstate.hook';

vi.mock('@/modules/profiles/presentation', () => ({
  useVerifyAuthentication: () => ({ data: { userId: 'user-1' }, error: null }),
}));
vi.mock('@/modules/property-reviews/presentation', () => {
  const ok = async () => ({ success: true });
  return {
    createReviewAction: ok,
    updateReviewAction: ok,
    deleteReviewAction: ok,
    toggleFavoriteReviewAction: ok,
  };
});
vi.mock('@/modules/real-estates/presentation', () => ({
  toggleFavoriteRealEstateAction: async () => ({ success: true }),
}));

// El perfil muestra reseñas propias y favoritos desde una sola query: toda
// mutación que los cambie tiene que invalidarla.
describe('invalidación del resumen del perfil', () => {
  it.each([
    ['crear reseña', useCreateReview],
    ['editar reseña', useUpdateReview],
    ['eliminar reseña', useDeleteReview],
    ['favorito de reseña', useToggleFavoriteReview],
    ['favorito de inmobiliaria', useToggleFavoriteRealEstate],
  ])('%s', async (_name, useMutationHook) => {
    const queryClient = new QueryClient();
    const queryKey = [USER_KEYS.currentUserSummary];
    queryClient.setQueryData(queryKey, {});
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => useMutationHook(), { wrapper });
    await act(() => result.current.mutateAsync({} as never));

    expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
  });
});
