'use client';

import { LazyMotion, m, domAnimation, Variants } from 'framer-motion';
import { Star, Building2, MapPin } from 'lucide-react';
import { manrope, playfair } from '@/constants/fonts.constant';
import type { SocialProofSectionProps } from '../../types';

const numberFormat = new Intl.NumberFormat('es-UY');

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants: Variants = {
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

/**
 * Social Proof Section - Displays platform statistics
 * Clean, minimalist design with subtle animations
 */
export const SocialProofSection = ({ stats }: SocialProofSectionProps) => {
  const items = [
    { icon: Star, value: stats.reviewCount, label: 'Reseñas publicadas' },
    { icon: MapPin, value: stats.addressCount, label: 'Direcciones con reseñas' },
    { icon: Building2, value: stats.realEstateCount, label: 'Inmobiliarias registradas' },
  ].filter((item) => item.value > 0);

  return (
    <LazyMotion features={domAnimation}>
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.5 }}
            className="mb-12 text-center "
          >
            <h2 className={`${playfair.className} text-2xl font-semibold  md:text-3xl`}>
              La confianza de la comunidad
            </h2>
            <p className={`${manrope.className} mt-3`}>Lo que ya se compartió en ReviUy</p>
          </m.div>

          <m.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col md:gap-6"
          >
            {items.map((stat) => (
              <m.div
                key={stat.label}
                variants={itemVariants}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="group flex flex-col items-center rounded-2xl border border-reviuy-gray-200/60 dark:bg-reviuy-gray-800/50 p-6 shadow-sm transition-all duration-300 hover:border-reviuy-gray-300 hover:shadow-lg md:p-8"
              >
                <div
                  className={`mb-4 rounded-xl p-3 transition-transform duration-300 group-hover:scale-110`}
                >
                  <stat.icon className="size-6 text-reviuy-gray-500" />
                </div>
                <span className={`${playfair.className} text-2xl font-bold  md:text-3xl`}>
                  {numberFormat.format(stat.value)}
                </span>
                <span className={`${manrope.className} mt-1 text-center text-sm`}>
                  {stat.label}
                </span>
              </m.div>
            ))}
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
};
