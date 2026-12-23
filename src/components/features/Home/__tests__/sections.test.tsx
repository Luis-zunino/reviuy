// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { FeaturedReview, TopReviewZone } from '@/modules/property-reviews/domain';
import { BentoReviewsSection } from '../components/BentoReviewsSection';
import { ReviewedZones } from '../components/ReviewedZones';
import { SocialProofSection } from '../components/SocialProofSection';

vi.mock('@/constants/fonts.constant', () => ({
  manrope: { className: 'manrope' },
  playfair: { className: 'playfair' },
}));

beforeAll(() => {
  // framer-motion (whileInView) lo necesita y jsdom no lo trae
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});

const review: FeaturedReview = {
  id: 'r1',
  title: 'Buen edificio',
  description: 'Tranquilo y luminoso',
  rating: 4,
  likes: 3,
  location: 'Pocitos, Montevideo',
};

const zone: TopReviewZone = {
  name: 'Pocitos',
  region: 'Montevideo',
  reviewCount: 2,
  avgZoneRating: 4.5,
  latestReviewTitle: 'Buen edificio',
};

describe('BentoReviewsSection', () => {
  it('muestra la reseña con sus estrellas y enlaza al detalle', () => {
    render(<BentoReviewsSection reviews={[review]} />);

    expect(screen.getByRole('link', { name: 'Buen edificio' })).toHaveAttribute(
      'href',
      '/review/r1/details'
    );
    expect(screen.getByRole('img', { name: '4 de 5 estrellas' })).toBeInTheDocument();
    expect(screen.getByText('Pocitos, Montevideo')).toBeInTheDocument();
  });

  it('"Ver todas las reseñas" lleva a una página que existe', () => {
    render(<BentoReviewsSection reviews={[review]} />);

    expect(screen.getByRole('link', { name: /Ver todas las reseñas/ })).toHaveAttribute(
      'href',
      '/explorar'
    );
  });

  it('solo usa la grilla asimétrica con 4 reseñas', () => {
    const reviews = ['a', 'b', 'c', 'd'].map((id) => ({ ...review, id }));
    const { rerender } = render(<BentoReviewsSection reviews={reviews} />);
    expect(screen.getAllByRole('article')[0]).toHaveClass('lg:row-span-2');

    rerender(<BentoReviewsSection reviews={reviews.slice(0, 3)} />);
    expect(screen.getAllByRole('article')[0]).not.toHaveClass('lg:row-span-2');
  });
});

describe('SocialProofSection', () => {
  it('muestra los contadores recibidos y omite los que están en cero', () => {
    render(
      <SocialProofSection stats={{ reviewCount: 12345, addressCount: 7, realEstateCount: 0 }} />
    );

    expect(screen.getByText('12.345')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.queryByText('Inmobiliarias registradas')).not.toBeInTheDocument();
  });
});

describe('ReviewedZones', () => {
  it('muestra cada barrio con su cantidad de reseñas y su media', () => {
    render(
      <ReviewedZones
        zones={[zone, { ...zone, name: 'Centro', reviewCount: 1, avgZoneRating: null }]}
      />
    );

    expect(screen.getByRole('heading', { name: 'Pocitos' })).toBeInTheDocument();
    expect(screen.getByText('2 reseñas')).toBeInTheDocument();
    expect(screen.getByText('4,5')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Centro' })).toBeInTheDocument();
    expect(screen.getByText('1 reseña')).toBeInTheDocument();
  });

  it('no inventa una calificación si nadie calificó la zona', () => {
    render(<ReviewedZones zones={[{ ...zone, avgZoneRating: null }]} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByText('calificación de la zona')).not.toBeInTheDocument();
  });
});
