// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NominatimEntity } from '@/modules/addresses';
import { PagesUrls } from '@/enums/pagesUrls.enum';
import { useSearcherAddressHome } from '../useSearcherAddressHome.hook';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const address = {
  osm_id: 123,
  osm_type: 'way',
  display_name: 'Avenida 18 de Julio',
} as NominatimEntity;

describe('useSearcherAddressHome', () => {
  beforeEach(() => vi.clearAllMocks());

  it('actualiza queryValue mientras el usuario escribe', () => {
    const { result } = renderHook(() => useSearcherAddressHome());

    act(() => result.current.form.setValue('address_text', 'avenida'));

    expect(result.current.queryValue).toBe('avenida');
    expect(push).not.toHaveBeenCalled();
  });

  it('navega una sola vez al elegir una dirección y limpia el buscador', () => {
    const { result } = renderHook(() => useSearcherAddressHome());

    act(() => result.current.form.setValue('address_text', 'avenida'));
    act(() => result.current.setOpen(true));
    act(() => result.current.onSelect(address));

    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith(PagesUrls.ADDRESS_DETAILS.replace(':osmId', 'W123'));
    expect(result.current.queryValue).toBeUndefined();
    expect(result.current.open).toBe(false);
  });
});
