// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReviewImage } from '@/modules/property-reviews';
import type { FormReviewSchema } from '@/schemas/review.schema';
import { compressImage } from '../../../utils/compressImage.util';
import { ImagesField } from '../index';

vi.mock('../../../utils/compressImage.util', () => ({ compressImage: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), warning: vi.fn() } }));

const existing = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `img-${index}`,
    url: `https://img.example.com/${index}.webp`,
  })) as ReviewImage[];

const photo = (name: string, type = 'image/jpeg') => new File(['x'], name, { type });

const Harness = ({ images }: { images?: ReviewImage[] }) => {
  const form = useForm<FormReviewSchema, undefined, FormReviewSchema>();
  const [isPreparing, setIsPreparing] = useState(false);
  const names = form.watch('images')?.map(({ name }) => name) ?? [];
  const removed = form.watch('removed_image_ids') ?? [];
  return (
    <>
      <ImagesField
        form={form}
        existingImages={images}
        isPreparing={isPreparing}
        isSaving={false}
        setIsPreparing={setIsPreparing}
      />
      <span data-testid="images">{names.join()}</span>
      <span data-testid="removed">{removed.join()}</span>
    </>
  );
};

const selectFiles = (files: File[]) =>
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files } });

describe('ImagesField', () => {
  beforeEach(() => {
    vi.mocked(compressImage)
      .mockReset()
      .mockImplementation(async (file) => file);
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  it('agrega fotos comprimidas y permite quitarlas', async () => {
    render(<Harness />);

    selectFiles([photo('a.jpg'), photo('b.jpg')]);

    expect(await screen.findByAltText('Foto nueva 2')).toBeInTheDocument();
    expect(compressImage).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto nueva 1' }));
    expect(screen.getByTestId('images')).toHaveTextContent(/^b\.jpg$/);
  });

  it('comprime de a una foto para no agotar la memoria', async () => {
    let active = 0;
    let maxActive = 0;
    vi.mocked(compressImage).mockImplementation(async (file) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return file;
    });
    render(<Harness />);

    selectFiles([photo('a.jpg'), photo('b.jpg'), photo('c.jpg')]);

    await waitFor(() =>
      expect(screen.getByTestId('images')).toHaveTextContent('a.jpg,b.jpg,c.jpg')
    );
    expect(maxActive).toBe(1);
  });

  it('cuenta las fotos publicadas dentro del máximo', async () => {
    render(<Harness images={existing(4)} />);

    selectFiles([photo('a.jpg'), photo('b.jpg')]);

    expect(await screen.findByText('Fotos (5/5)')).toBeInTheDocument();
    expect(screen.getByTestId('images')).toHaveTextContent(/^a\.jpg$/);
    expect(screen.getByRole('button', { name: 'Agregar fotos' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  it('marca una foto publicada para eliminarla al guardar', () => {
    render(<Harness images={existing(2)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto publicada 1' }));

    expect(screen.getByTestId('removed')).toHaveTextContent(/^img-0$/);
    expect(screen.getByText('Fotos (1/5)')).toBeInTheDocument();
  });

  it('conserva el foco del teclado y anuncia el estado', async () => {
    let finish!: (file: File) => void;
    vi.mocked(compressImage).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    render(<Harness images={existing(1)} />);
    const picker = screen.getByRole('button', { name: 'Agregar fotos' });
    expect(screen.getByRole('status')).toHaveTextContent('1 de 5 fotos');

    picker.focus();
    selectFiles([photo('a.jpg')]);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Preparando fotos'));
    expect(picker).toHaveAttribute('tabindex', '0');
    expect(picker).toHaveFocus();

    finish(photo('a.jpg'));
    const removeButton = await screen.findByRole('button', { name: 'Quitar foto nueva 1' });
    removeButton.focus();
    fireEvent.click(removeButton);
    expect(picker).toHaveFocus();
  });

  it('descarta formatos no permitidos y archivos ilegibles', async () => {
    vi.mocked(compressImage).mockRejectedValueOnce(new Error('dañada'));
    render(<Harness />);

    selectFiles([photo('rota.jpg'), photo('ok.png', 'image/png'), photo('x.gif', 'image/gif')]);

    await waitFor(() => expect(screen.getByTestId('images')).toHaveTextContent(/^ok\.png$/));
    expect(compressImage).toHaveBeenCalledTimes(2);
  });
});
