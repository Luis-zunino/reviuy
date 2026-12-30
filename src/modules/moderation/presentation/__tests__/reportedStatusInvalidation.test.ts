// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { REAL_ESTATE_REVIEWS, REVIEW_KEYS } from '@/constants/query-keys.constant';
import { useReportReview } from '@/modules/property-reviews/presentation/reportReview.hook';
import { useReportRealEstate } from '@/modules/real-estates/presentation/reportRealEstate.hook';
import { useReportRealEstateReview } from '@/modules/real-estates/presentation/reportRealEstateReview.hook';

vi.mock('@/lib/supabase/client', () => ({ supabaseClient: {} }));
vi.mock('@/modules/profiles/presentation', () => ({
  useVerifyAuthentication: () => ({ data: { userId: 'user-1' }, error: null }),
}));
vi.mock('@/modules/moderation/presentation', () => {
  const ok = async () => ({ success: true });
  return {
    reportReviewAction: ok,
    reportRealEstateAction: ok,
    reportRealEstateReviewAction: ok,
  };
});

// "Ya reportado" se guarda 5 minutos: sin invalidarlo, el botón sigue ofreciendo reportar.
describe('invalidación del estado "ya reportado"', () => {
  it.each([
    ['reseña', useReportReview, REVIEW_KEYS.hasUserReportedReview],
    ['inmobiliaria', useReportRealEstate, REAL_ESTATE_REVIEWS.hasUserReportedRealEstate],
    [
      'reseña de inmobiliaria',
      useReportRealEstateReview,
      REAL_ESTATE_REVIEWS.hasUserReportedRealEstateReview,
    ],
  ])('%s', async (_name, useReportHook, key) => {
    const queryClient = new QueryClient();
    const queryKey = [key, 'id-1'];
    queryClient.setQueryData(queryKey, false);
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => useReportHook(), { wrapper });
    await act(() => result.current.mutateAsync({} as never));

    expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
  });
});
