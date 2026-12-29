// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCreateOrUpdateReviewForm } from '../useCreateOrUpdateReviewForm';

const { useCheckUserReviewForAddress, warning } = vi.hoisted(() => ({
  useCheckUserReviewForAddress: vi.fn(),
  warning: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({}),
}));
vi.mock('sonner', () => ({ toast: { warning, error: vi.fn() } }));
vi.mock('@/components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ isAuthenticated: true }),
}));
vi.mock('@/modules/property-reviews', () => ({
  useCheckUserReviewForAddress,
  useCreateReview: () => ({}),
  useDeleteReviewImage: () => ({}),
  useUpdateReview: () => ({}),
  useUploadReviewImage: () => ({}),
}));

const queryClient = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

// El usuario ya reseñó el apartamento "1".
const existingReview = { id: 'review-1' };

describe('useCreateOrUpdateReviewForm — aviso de duplicado', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    useCheckUserReviewForAddress.mockImplementation(({ apartmentNumber }) => ({
      data: apartmentNumber === '1' ? existingReview : null,
    }));
  });
  afterEach(() => vi.useRealTimers());

  const type = (form: ReturnType<typeof useCreateOrUpdateReviewForm>, value: string) =>
    act(() => {
      form.setValue('apartment_number', value);
      vi.advanceTimersByTime(100);
    });

  it('no consulta mientras no haya dirección elegida', () => {
    renderHook(() => useCreateOrUpdateReviewForm({}), { wrapper });

    expect(useCheckUserReviewForAddress).toHaveBeenLastCalledWith(
      expect.objectContaining({ osmId: undefined })
    );
  });

  it('no avisa por los valores intermedios al escribir', () => {
    const { result } = renderHook(() => useCreateOrUpdateReviewForm({}), { wrapper });

    type(result.current, '1');
    type(result.current, '12');
    act(() => vi.advanceTimersByTime(500));

    expect(useCheckUserReviewForAddress).toHaveBeenLastCalledWith(
      expect.objectContaining({ apartmentNumber: '12' })
    );
    expect(warning).not.toHaveBeenCalled();
  });

  it('avisa cuando el valor final ya fue reseñado', () => {
    const { result } = renderHook(() => useCreateOrUpdateReviewForm({}), { wrapper });

    type(result.current, '1');
    act(() => vi.advanceTimersByTime(500));

    expect(warning).toHaveBeenCalledTimes(1);
  });
});
