// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { HomeHighlights } from '@/modules/property-reviews/domain';
import { Home } from '../index';

vi.mock('@/constants/fonts.constant', () => ({
  manrope: {
    className: 'mock-manrope-font',
  },
}));

vi.mock('../components', () => ({
  HeroSection: ({ reviews }: { reviews: unknown[] }) => (
    <section data-reviews={reviews.length}>HeroSection</section>
  ),
  BentoReviewsSection: ({ reviews }: { reviews: unknown[] }) => (
    <section data-reviews={reviews.length}>BentoReviewsSection</section>
  ),
  SocialProofSection: () => <section>SocialProofSection</section>,
  WhySection: () => <section>WhySection</section>,
  ReviewedZones: () => <section>ReviewedZones</section>,
  Tips: () => <section>Tips</section>,
  PrivacySection: () => <section>PrivacySection</section>,
}));

const highlights: HomeHighlights = {
  stats: { reviewCount: 6, addressCount: 5, realEstateCount: 1 },
  featuredReviews: Array.from({ length: 6 }, (_, i) => ({
    id: `r${i}`,
    title: `Reseña ${i}`,
    description: 'Descripción',
    rating: 4,
    likes: 0,
    location: null,
  })),
  topZones: [
    {
      name: 'Pocitos',
      region: 'Montevideo',
      reviewCount: 6,
      avgZoneRating: 4,
      latestReviewTitle: 'Reseña 0',
    },
  ],
};

const sectionNames = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('section'), (section) => section.textContent);

describe('Home', () => {
  it('con datos reales muestra todas las secciones en orden', () => {
    const { container } = render(<Home highlights={highlights} />);

    expect(sectionNames(container)).toEqual([
      'HeroSection',
      'BentoReviewsSection',
      'SocialProofSection',
      'WhySection',
      'ReviewedZones',
      'Tips',
      'PrivacySection',
    ]);
    expect(container.firstChild).toHaveClass('mock-manrope-font relative flex flex-col');
  });

  it('reparte las reseñas entre la grilla y el hero sin repetirlas', () => {
    render(<Home highlights={highlights} />);

    expect(screen.getByText('BentoReviewsSection')).toHaveAttribute('data-reviews', '4');
    expect(screen.getByText('HeroSection')).toHaveAttribute('data-reviews', '2');
  });

  it.each([
    [
      'la base está vacía',
      {
        stats: { reviewCount: 0, addressCount: 0, realEstateCount: 0 },
        featuredReviews: [],
        topZones: [],
      },
    ],
    ['los datos no cargaron', null],
  ])('oculta las secciones de datos si %s', (_, emptyHighlights) => {
    const { container } = render(<Home highlights={emptyHighlights} />);

    expect(sectionNames(container)).toEqual([
      'HeroSection',
      'WhySection',
      'Tips',
      'PrivacySection',
    ]);
  });
});
