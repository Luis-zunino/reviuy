// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReviewPublicWithRelations } from '@/modules/property-reviews';
import { ImagesField } from '../../components/ImagesField';
import { compressImage } from '../../utils/compressImage.util';
import { useCreateOrUpdateReviewForm } from '../useCreateOrUpdateReviewForm';

const mocks = vi.hoisted(() => ({
  checkExisting: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: mocks.push, replace: mocks.replace }));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useParams: () => ({ id: 'review-1' }),
}));
vi.mock('@/components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ isAuthenticated: true }),
}));
vi.mock('@/modules/property-reviews', () => ({
  useCheckUserReviewForAddress: () => ({ data: mocks.checkExisting() }),
  useCreateReview: () => ({ mutateAsync: mocks.create }),
  useUpdateReview: () => ({ mutateAsync: mocks.update }),
  useUploadReviewImage: () => ({ mutateAsync: mocks.upload }),
  useDeleteReviewImage: () => ({ mutateAsync: mocks.remove }),
}));
vi.mock('../../utils/compressImage.util', () => ({ compressImage: vi.fn() }));
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    warning: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

const createReview = (overrides = {}) =>
  ({
    id: 'review-1',
    is_mine: true,
    title: 'Un título suficientemente largo',
    description: 'Una descripción suficientemente larga',
    rating: 4,
    zone_rating: 4,
    property_type: 'house',
    address_text: 'Calle 1',
    address_osm_id: 'N123',
    latitude: -34.9,
    longitude: -56.1,
    review_rooms: [],
    real_estates: null,
    review_images: [{ id: 'img-1', url: 'https://img.example.com/1.webp' }],
    ...overrides,
  }) as unknown as ReviewPublicWithRelations;

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

const queryClient = new QueryClient();

const Harness = ({ review }: { review?: ReviewPublicWithRelations | null }) => {
  const form = useCreateOrUpdateReviewForm({ defaultValues: review, isUpdate: true });
  return (
    <form onSubmit={form.handleSubmit(form.onSubmit)}>
      <input aria-label="Título" {...form.register('title')} />
      <ImagesField
        form={form.form}
        existingImages={form.existingImages}
        isPreparing={form.isPreparingImages}
        isSaving={form.isSubmitting}
        setIsPreparing={form.setIsPreparingImages}
      />
      <button type="submit" disabled={form.isSubmitDisabled}>
        Guardar
      </button>
    </form>
  );
};

const withClient = (review?: ReviewPublicWithRelations | null) => (
  <QueryClientProvider client={queryClient}>
    <Harness review={review} />
  </QueryClientProvider>
);

const photo = new File(['x'], 'nueva.jpg', { type: 'image/jpeg' });
const selectPhoto = () =>
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [photo] } });
const saveButton = () => screen.getByRole('button', { name: 'Guardar' });
const titleInput = () => screen.getByLabelText<HTMLInputElement>('Título');

describe('useCreateOrUpdateReviewForm (edición con fotos)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(compressImage).mockImplementation(async (file) => file);
    mocks.checkExisting.mockReturnValue(null);
    mocks.update.mockResolvedValue({ success: true, data: { id: 'review-1' } });
    mocks.upload.mockResolvedValue({ success: true });
    mocks.remove.mockResolvedValue({ success: true });
    vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  it('no deja guardar mientras se comprimen las fotos', async () => {
    const compression = deferred<File>();
    vi.mocked(compressImage).mockReturnValue(compression.promise);
    render(withClient(createReview()));

    selectPhoto();
    await waitFor(() => expect(saveButton()).toBeDisabled());
    fireEvent.submit(saveButton().closest('form')!);
    await act(async () => {});
    expect(mocks.update).not.toHaveBeenCalled();

    await act(async () => compression.resolve(photo));
    expect(saveButton()).toBeEnabled();
    fireEvent.click(saveButton());
    await waitFor(() =>
      expect(mocks.upload).toHaveBeenCalledWith({ reviewId: 'review-1', file: photo })
    );
  });

  it('mantiene fotos y bloqueo si la reseña se recarga durante la subida', async () => {
    const upload = deferred<unknown>();
    mocks.upload.mockReturnValue(upload.promise);
    const { rerender } = render(withClient(createReview()));
    selectPhoto();
    await screen.findByAltText('Foto nueva 1');

    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.upload).toHaveBeenCalled());
    rerender(withClient(createReview({ updated_at: 'nuevo' })));

    expect(screen.getByAltText('Foto nueva 1')).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    fireEvent.submit(saveButton().closest('form')!);
    await act(async () => {});
    expect(mocks.replace).not.toHaveBeenCalled();

    await act(async () => upload.resolve({}));
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith('/review/review-1/details');
    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
  });

  it('avisa que ya existe otra reseña en la dirección, pero no mientras guarda', async () => {
    const upload = deferred<unknown>();
    mocks.upload.mockReturnValue(upload.promise);
    const { rerender, unmount } = render(withClient(createReview()));
    selectPhoto();
    await screen.findByAltText('Foto nueva 1');
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.upload).toHaveBeenCalled());

    // Al publicar, la consulta se refresca y encuentra la reseña recién creada.
    mocks.checkExisting.mockReturnValue({ id: 'recien-creada' });
    rerender(withClient(createReview({ likes: 1 })));
    await act(async () => upload.resolve({}));
    expect(toast.warning).not.toHaveBeenCalled();
    unmount();

    render(withClient(createReview()));
    expect(toast.warning).toHaveBeenCalledExactlyOnceWith(
      'Ya has reseñado esta propiedad',
      expect.anything()
    );
  });

  it('no acepta fotos nuevas mientras guarda, porque ya no se subirían', async () => {
    const upload = deferred<unknown>();
    mocks.upload.mockReturnValue(upload.promise);
    render(withClient(createReview()));
    selectPhoto();
    await screen.findByAltText('Foto nueva 1');
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.upload).toHaveBeenCalled());

    selectPhoto();
    await act(async () => {});

    expect(compressImage).toHaveBeenCalledTimes(1);
    expect(screen.queryByAltText('Foto nueva 2')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Guardando la reseña');
  });

  it('no trae de vuelta a quien salió durante la subida', async () => {
    const upload = deferred<unknown>();
    mocks.upload.mockReturnValue(upload.promise);
    const { unmount } = render(withClient(createReview()));
    selectPhoto();
    await screen.findByAltText('Foto nueva 1');
    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.upload).toHaveBeenCalled());

    unmount();
    await act(async () => upload.resolve({}));

    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(1);
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('elimina las fotos quitadas antes de subir las nuevas', async () => {
    const removal = deferred<unknown>();
    mocks.remove.mockReturnValue(removal.promise);
    render(withClient(createReview()));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto publicada 1' }));
    selectPhoto();
    await screen.findByAltText('Foto nueva 1');

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(mocks.remove).toHaveBeenCalledWith({ imageId: 'img-1', reviewId: 'review-1' })
    );
    expect(mocks.upload).not.toHaveBeenCalled();
    await act(async () => removal.resolve({}));
    expect(mocks.upload).toHaveBeenCalledTimes(1);
  });

  it('una recarga no pisa cambios sin guardar, pero sí actualiza un formulario intacto', async () => {
    const { rerender } = render(withClient(createReview()));

    rerender(withClient(createReview({ title: 'Título actualizado en otro lado' })));
    await waitFor(() => expect(titleInput().value).toBe('Título actualizado en otro lado'));

    fireEvent.change(titleInput(), { target: { value: 'Texto que estoy escribiendo' } });
    rerender(withClient(createReview({ likes: 7 })));
    await act(async () => {});
    expect(titleInput().value).toBe('Texto que estoy escribiendo');
  });

  it('permite reintentar cuando falla el guardado, sin perder las fotos', async () => {
    mocks.update.mockResolvedValueOnce({ success: false, message: 'Error' });
    render(withClient(createReview()));
    selectPhoto();
    await screen.findByAltText('Foto nueva 1');

    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(saveButton()).toBeEnabled());
    expect(mocks.upload).not.toHaveBeenCalled();

    fireEvent.click(saveButton());
    await waitFor(() => expect(mocks.upload).toHaveBeenCalledTimes(1));
  });

  it('no repite el aviso si falló la mutación, que ya lo mostró', async () => {
    mocks.update.mockRejectedValueOnce(new Error('Límite alcanzado'));
    render(withClient(createReview()));

    fireEvent.click(saveButton());

    await waitFor(() => expect(toast.dismiss).toHaveBeenCalled());
    await waitFor(() => expect(saveButton()).toBeEnabled());
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('avisa si falla algo ajeno a la mutación', async () => {
    mocks.replace.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    render(withClient(createReview()));

    fireEvent.click(saveButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledExactlyOnceWith('Error inesperado', expect.anything())
    );
    expect(toast.dismiss).toHaveBeenCalled();
  });

  it('nunca crea una reseña si se pierden los datos de la que se edita', async () => {
    const { rerender } = render(withClient(createReview()));
    rerender(withClient(null));

    fireEvent.click(saveButton());

    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
