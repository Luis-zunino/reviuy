// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useListRealEstate } from '../useListRealEstate.hook';

const { useInfiniteRealEstates } = vi.hoisted(() => ({ useInfiniteRealEstates: vi.fn() }));

vi.mock('@/modules/real-estates/presentation', () => ({ useInfiniteRealEstates }));

describe('useListRealEstate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    useInfiniteRealEstates.mockReturnValue({});
  });
  afterEach(() => vi.useRealTimers());

  it('busca por nombre después del debounce', () => {
    const { result } = renderHook(() => useListRealEstate());

    act(() => result.current.form.setValue('real_estate_name', 'abc'));
    expect(result.current.searchedName).toBe('abc');
    expect(useInfiniteRealEstates).toHaveBeenLastCalledWith({ search: '', rating: 0 });

    act(() => vi.advanceTimersByTime(300));
    expect(useInfiniteRealEstates).toHaveBeenLastCalledWith({ search: 'abc', rating: 0 });
  });

  it('filtra por calificación y limpia los filtros', () => {
    const { result } = renderHook(() => useListRealEstate());

    act(() => {
      result.current.form.setValue('real_estate_name', 'abc');
      result.current.form.setValue('rating', 4);
    });
    act(() => vi.advanceTimersByTime(300));
    expect(useInfiniteRealEstates).toHaveBeenLastCalledWith({ search: 'abc', rating: 4 });

    act(() => result.current.handleClearFilters());
    act(() => vi.advanceTimersByTime(300));
    expect(useInfiniteRealEstates).toHaveBeenLastCalledWith({ search: '', rating: 0 });
  });
});
