'use client';

import { manrope } from '@/constants/fonts.constant';
import {
  HeroSection,
  BentoReviewsSection,
  SocialProofSection,
  WhySection,
  ReviewedZones,
  Tips,
  PrivacySection,
} from './components';
import type { HomeProps } from './types';

/** Las primeras van en la grilla de destacadas; las que siguen, en el hero. */
const BENTO_REVIEWS = 4;

/**
 * Home - Landing page rediseñada con filosofía editorial
 * Las reseñas son el centro. Secciones ordenadas por importancia:
 * Hero (propuesta de valor) → Reseñas destacadas → Stats → Por qué funciona
 * → Barrios comentados → Tips → Privacidad
 *
 * Reseñas, stats y barrios se ocultan si todavía no hay datos reales.
 */
export const Home = ({ highlights }: HomeProps) => {
  const featuredReviews = highlights?.featuredReviews ?? [];
  const topZones = highlights?.topZones ?? [];
  const stats = highlights?.stats;

  return (
    <div className={`${manrope.className} relative flex flex-col`}>
      <HeroSection reviews={featuredReviews.slice(BENTO_REVIEWS)} />
      {featuredReviews.length > 0 && (
        <BentoReviewsSection reviews={featuredReviews.slice(0, BENTO_REVIEWS)} />
      )}
      {stats && stats.reviewCount > 0 && <SocialProofSection stats={stats} />}
      <WhySection />
      {topZones.length > 0 && <ReviewedZones zones={topZones} />}
      <Tips />
      <PrivacySection />
    </div>
  );
};
