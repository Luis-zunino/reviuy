// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReviewExcerptCard } from '..';

vi.mock('@/constants/fonts.constant', () => ({ manrope: { className: 'manrope' } }));

const baseProps = {
  title: 'Buen edificio',
  description: 'Tranquilo y luminoso',
  rating: 4,
  footer: <span>Pie</span>,
};

describe('ReviewExcerptCard', () => {
  it('muestra título, descripción, estrellas y pie', () => {
    render(<ReviewExcerptCard {...baseProps} className="lg:col-span-2" />);

    expect(screen.getByRole('heading', { name: 'Buen edificio' })).toBeInTheDocument();
    expect(screen.getByText('Tranquilo y luminoso')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '4 de 5 estrellas' })).toBeInTheDocument();
    expect(screen.getByText('Pie')).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveClass('lg:col-span-2');
  });

  it('solo muestra la etiqueta de la esquina si se la pasan', () => {
    const { rerender } = render(<ReviewExcerptCard {...baseProps} />);
    expect(screen.queryByText('No recomiendo')).not.toBeInTheDocument();

    rerender(<ReviewExcerptCard {...baseProps} cornerLabel="No recomiendo" />);
    expect(screen.getByText('No recomiendo')).toBeInTheDocument();
  });
});
