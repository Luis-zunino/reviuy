'use client';

import { LazyMotion, m, domAnimation, Variants } from 'framer-motion';
import { MapPin, Star, MessageSquareText, ArrowRight } from 'lucide-react';
import { StarRatingDisplay } from '@/components/common/StarRating';
import { manrope, playfair } from '@/constants/fonts.constant';
import { cn } from '@/lib/utils/cn';
import Link from 'next/link';
import { PagesUrls } from '@/enums';
import type { TopReviewZone } from '@/modules/property-reviews/domain';
import type { ReviewedZonesProps } from '../../types';

const cardStyles = [
  'from-reviuy-gray-100/50 to-reviuy-gray-50/30 border-reviuy-gray-300/50 dark:border-reviuy-gray-600/30',
  'from-reviuy-gray-50/50 to-reviuy-gray-100/30 dark:from-reviuy-gray-800/20 dark:to-reviuy-gray-900/30 border-reviuy-gray-200/50 dark:border-reviuy-gray-700/30',
];

const formatReviewCount = (count: number) => `${count} ${count === 1 ? 'reseña' : 'reseñas'}`;

const ratingFormat = new Intl.NumberFormat('es-UY', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

/** Barrio con más reseñas: tarjeta alta con la calificación en grande. */
const LeadZoneCard = ({ zone }: { zone: TopReviewZone }) => (
  <m.div
    variants={cardVariants}
    whileHover={{ y: -4, transition: { duration: 0.2 } }}
    className={cn(
      'group relative flex flex-col rounded-2xl border bg-linear-to-br p-6 shadow-sm transition-all duration-300 hover:shadow-lg sm:col-span-2 lg:col-span-1 lg:row-span-2',
      cardStyles[0]
    )}
  >
    {zone.avgZoneRating !== null && (
      <div className="mb-4 flex items-center gap-2">
        <span className={`${playfair.className} text-5xl font-bold text-foreground`}>
          {ratingFormat.format(zone.avgZoneRating)}
        </span>
        <div className="flex flex-col">
          <StarRatingDisplay rating={zone.avgZoneRating} showLabel={false} />
          <span className={`${manrope.className} text-xs text-muted-foreground`}>
            calificación de la zona
          </span>
        </div>
      </div>
    )}

    <h3 className={`${manrope.className} mb-1 text-xl font-bold text-foreground`}>{zone.name}</h3>
    <p
      className={`${manrope.className} mb-4 flex items-center gap-1 text-sm text-muted-foreground`}
    >
      <MapPin className="size-3.5" />
      {zone.region}
    </p>

    <span
      className={`${manrope.className} mb-4 flex items-center gap-1.5 text-sm font-medium text-foreground`}
    >
      <MessageSquareText className="size-4 text-reviuy-gray-500" />
      {formatReviewCount(zone.reviewCount)}
    </span>

    <div className="mt-auto rounded-xl border border-reviuy-gray-200/40 dark:border-reviuy-gray-700/30 bg-white/40 dark:bg-reviuy-gray-800/40 px-4 py-3 backdrop-blur-sm">
      <p className={`${manrope.className} text-sm italic leading-relaxed text-muted-foreground`}>
        &ldquo;{zone.latestReviewTitle}&rdquo;
      </p>
    </div>
  </m.div>
);

const ZoneCard = ({ zone }: { zone: TopReviewZone }) => (
  <m.div
    variants={cardVariants}
    whileHover={{ y: -4, transition: { duration: 0.2 } }}
    className={cn(
      'group relative flex flex-col rounded-2xl border bg-linear-to-br p-5 shadow-sm transition-all duration-300 hover:shadow-lg',
      cardStyles[1]
    )}
  >
    <div className="mb-3 flex items-center justify-between">
      <div>
        <h3 className={`${manrope.className} text-base font-bold text-foreground`}>{zone.name}</h3>
        <p className={`${manrope.className} flex items-center gap-1 text-xs text-muted-foreground`}>
          <MapPin className="size-3" />
          {zone.region}
        </p>
      </div>
      {zone.avgZoneRating !== null && (
        <div className="flex items-center gap-1 rounded-full bg-white/60 dark:bg-reviuy-gray-800/60 px-2.5 py-1 shadow-xs backdrop-blur-sm">
          <Star
            className="size-3 fill-reviuy-gray-500 text-reviuy-gray-500"
            aria-hidden="true"
          />
          <span className="sr-only">Calificación de la zona:</span>
          <span className={`${manrope.className} text-sm font-bold text-foreground`}>
            {ratingFormat.format(zone.avgZoneRating)}
          </span>
        </div>
      )}
    </div>

    <span className="mb-3 flex items-center gap-1 text-xs text-muted-foreground">
      <MessageSquareText className="size-3.5" />
      {formatReviewCount(zone.reviewCount)}
    </span>

    <p
      className={`${manrope.className} text-sm italic leading-relaxed text-muted-foreground line-clamp-2`}
    >
      &ldquo;{zone.latestReviewTitle}&rdquo;
    </p>
  </m.div>
);

/**
 * ReviewedZones - Barrios con más reseñas, con la última reseña de cada uno
 * Enfocado en opiniones y métricas de reseñas, no en propiedades
 */
export const ReviewedZones = ({ zones: [leadZone, ...otherZones] }: ReviewedZonesProps) => {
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
            className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
          >
            <div>
              <h2
                className={`${playfair.className} text-3xl font-bold text-foreground md:text-4xl`}
              >
                Barrios más comentados
              </h2>
              <p
                className={`${manrope.className} mt-3 max-w-xl text-base leading-relaxed text-muted-foreground`}
              >
                Descubrí lo que dicen los inquilinos sobre cada zona antes de decidir
              </p>
            </div>
            <Link
              href={PagesUrls.EXPLORE_REVIEWS}
              className={cn(
                manrope.className,
                'group hidden items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-foreground/70 md:inline-flex'
              )}
            >
              Explorar todas las zonas
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </m.div>

          {/* Zone grid */}
          <m.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <LeadZoneCard zone={leadZone} />
            {otherZones.map((zone) => (
              <ZoneCard key={`${zone.name}-${zone.region}`} zone={zone} />
            ))}
          </m.div>

          {/* Mobile CTA */}
          <m.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-8 flex justify-center md:hidden"
          >
            <Link
              href={PagesUrls.EXPLORE_REVIEWS}
              className={cn(
                manrope.className,
                'group inline-flex items-center gap-2 rounded-xl border border-reviuy-gray-300 dark:border-reviuy-gray-600 bg-white dark:bg-reviuy-gray-800 px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-all hover:shadow-md'
              )}
            >
              Explorar todas las zonas
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
};
