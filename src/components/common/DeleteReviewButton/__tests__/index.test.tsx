// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { REVIEW_KEYS } from '@/constants/query-keys.constant';
import { DeleteReviewButton } from '../index';

const { mutateAsync, replace } = vi.hoisted(() => ({ mutateAsync: vi.fn(), replace: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/modules/property-reviews/presentation', () => ({
  useDeleteReview: () => ({ mutateAsync, isPending: false }),
}));
vi.mock('@/components/common', () => ({
  DeleteReviewDialog: ({ onConfirm }: { onConfirm: () => void }) => (
    <button onClick={onConfirm}>Confirmar</button>
  ),
}));
vi.mock('sonner', () => ({
  toast: { loading: vi.fn(), dismiss: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

const review = { id: 'r1', is_mine: true, title: 'T', address_osm_id: 'N123' } as never;
const reviewKey = [REVIEW_KEYS.getReviewById, 'r1'];

const setup = (success: boolean) => {
  mutateAsync.mockImplementation(async (_variables, { onSuccess }) =>
    onSuccess({ success, message: '' })
  );
  const queryClient = new QueryClient();
  queryClient.setQueryData(reviewKey, { id: 'r1' });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <DeleteReviewButton review={review} />
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  return { queryClient, ...view };
};

describe('DeleteReviewButton', () => {
  beforeEach(() => vi.clearAllMocks());

  it('va a la dirección y olvida la reseña recién al salir de la página', async () => {
    const { queryClient, unmount } = setup(true);

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/address/N123'));
    expect(queryClient.getQueryData(reviewKey)).toBeDefined();

    unmount();
    expect(queryClient.getQueryData(reviewKey)).toBeUndefined();
  });

  it('no navega ni toca la caché si no se pudo eliminar', async () => {
    const { queryClient, unmount } = setup(false);
    await waitFor(() => expect(mutateAsync).toHaveBeenCalled());

    unmount();
    expect(replace).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(reviewKey)).toBeDefined();
  });
});
