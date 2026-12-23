// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ReviewImage } from '@/modules/property-reviews';
import { ReviewGallery } from '../index';

const images = [1, 2, 3].map((id) => ({
  id: `img-${id}`,
  url: `https://img.example.com/${id}.webp`,
})) as ReviewImage[];

describe('ReviewGallery', () => {
  it('no muestra nada sin fotos', () => {
    const { container } = render(<ReviewGallery />);

    expect(container).toBeEmptyDOMElement();
  });

  it('amplía una foto y navega en forma circular', () => {
    render(<ReviewGallery images={images} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ampliar foto 3 de 3' }));
    expect(screen.getByAltText('Foto 3 de la reseña')).toHaveAttribute('src', images[2].url);

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByAltText('Foto 1 de la reseña')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    expect(screen.getByAltText('Foto 3 de la reseña')).toBeInTheDocument();
  });
});
