// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useUpdateReviewForm } from '../useUpdateReviewForm';

const useGetReviewById = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'r1' }) }));
vi.mock('@/modules/property-reviews', () => ({ useGetReviewById }));
vi.mock('../../../hooks', () => ({ useCreateOrUpdateReviewForm: () => ({}) }));

describe('useUpdateReviewForm', () => {
  it.each([
    ['cargando', { data: undefined, isLoading: true, error: null }, false],
    ['falló la carga', { data: undefined, isLoading: false, error: new Error('red') }, true],
    ['no existe', { data: null, isLoading: false, error: null }, true],
    ['cargada', { data: { id: 'r1' }, isLoading: false, error: null }, false],
    [
      'falló una recarga en segundo plano',
      { data: { id: 'r1' }, isLoading: false, error: new Error('red') },
      false,
    ],
  ])('%s', (_name, query, isError) => {
    useGetReviewById.mockReturnValue(query);

    expect(renderHook(() => useUpdateReviewForm()).result.current.isError).toBe(isError);
  });
});
