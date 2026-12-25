'use client';

import { LazyMotion, m, domAnimation, Variants } from 'framer-motion';
import Link from 'next/link';
import { MapPin, ThumbsUp } from 'lucide-react';
import { ReviewExcerptCard } from '@/components/common/ReviewExcerptCard';
import { Badge } from '@/components/ui/badge';
import { manrope, playfair } from '@/constants/fonts.constant';
import { PagesUrls } from '@/enums';
import { cn } from '@/lib/utils/cn';
import type { FeaturedReview } from '@/modules/property-reviews/domain';
import type { FeaturedReviewsProps } from '../../types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut',
    },
  },
};

interface FeaturedReviewCardProps {
  review: FeaturedReview;
  className?: string;
}

const MotionReviewExcerptCard = m.create(ReviewExcerptCard);

const FeaturedReviewCard = ({ review, className }: FeaturedReviewCardProps) => (
  <MotionReviewExcerptCard
    variants={cardVariants}
    whileHover={{
      y: -6,
      transition: { duration: 0.25, ease: 'easeOut' },
    }}
    className={className}
    rating={review.rating}
    description={review.description}
    title={
      // El enlace cubre toda la tarjeta
      <Link
        href={PagesUrls.REVIEW_DETAILS.replace(':id', review.id)}
        className="p-0 text-foreground after:absolute after:inset-0 after:rounded-2xl hover:bg-transparent"
      >
        {review.title}
      </Link>
    }
    footer={
      <>
        <div className="flex flex-col">
          {review.location && (
            <span
              className={`${manrope.className} flex items-center gap-1 text-sm font-medium text-foreground`}
            >
              <MapPin className="size-3" />
              {review.location}
            </span>
          )}
        </div>
        <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-muted-foreground">
          <ThumbsUp aria-hidden="true" />
          <span className="sr-only">Votos positivos:</span>
          {review.likes}
        </Badge>
      </>
    }
  />
);

// Una alta, dos chicas y una ancha
const bentoClasses = ['sm:col-span-2 lg:col-span-1 lg:row-span-2', '', '', 'lg:col-span-2'];

/**
 * Bento Reviews Section - Dynamic grid layout for featured reviews
 * Implements Bento Grid design pattern with subtle borders and soft shadows
 */
export const BentoReviewsSection = ({ reviews }: FeaturedReviewsProps) => {
  // El diseño asimétrico necesita las 4; con menos deja huecos.
  const isBento = reviews.length === bentoClasses.length;

  return (
    <LazyMotion features={domAnimation}>
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.5 }}
            className="mb-12"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2
                  className={`${playfair.className} text-3xl font-bold text-foreground md:text-4xl`}
                >
                  Reseñas destacadas
                </h2>
                <p className={`${manrope.className} mt-3 max-w-xl text-muted-foreground`}>
                  Las experiencias de inquilinos mejor votadas por la comunidad
                </p>
              </div>
              <m.a
                href={PagesUrls.EXPLORE_REVIEWS}
                whileHover={{ x: 4 }}
                className={`${manrope.className} group inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-foreground/70`}
              >
                Ver todas las reseñas{' '}
                <span className="transition-transform duration-200 group-hover:translate-x-1">
                  &rarr;
                </span>
              </m.a>
            </div>
          </m.div>

          {/* Bento Grid */}
          <m.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            className={cn(
              'grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
              isBento && 'lg:grid-rows-2'
            )}
          >
            {reviews.map((review, i) => (
              <FeaturedReviewCard
                key={review.id}
                review={review}
                className={isBento ? bentoClasses[i] : undefined}
              />
            ))}
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
};
