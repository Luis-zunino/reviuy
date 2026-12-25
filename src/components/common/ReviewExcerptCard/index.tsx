import { Quote } from 'lucide-react';
import { StarRatingDisplay } from '@/components/common/StarRating';
import { manrope } from '@/constants/fonts.constant';
import { cn } from '@/lib/utils/cn';
import type { ReviewExcerptCardProps } from './types';

/**
 * Tarjeta con el extracto de una reseña: estrellas, título, descripción y pie.
 * Acepta los props de `<article>`, así que se puede animar con `m.create`.
 */
export const ReviewExcerptCard = ({
  title,
  description,
  rating,
  ratingSize,
  footer,
  cornerLabel,
  quoteClassName,
  className,
  ...props
}: ReviewExcerptCardProps) => (
  <article
    className={cn(
      'group relative flex flex-col rounded-2xl border border-zinc-200/50 dark:border-zinc-700/50 dark:bg-reviuy-gray-800/50 p-5 shadow-sm transition-all duration-300',
      'hover:border-zinc-300/70 dark:hover:border-zinc-600/70 hover:shadow-lg',
      className
    )}
    {...props}
  >
    {cornerLabel && (
      <div className="absolute right-3 top-3 z-10 rounded-full bg-reviuy-gray-100 dark:bg-reviuy-gray-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-reviuy-gray-500 dark:text-reviuy-gray-400">
        {cornerLabel}
      </div>
    )}

    <Quote
      className={cn(
        'absolute right-4 top-4 size-6 text-reviuy-gray-200 dark:text-reviuy-gray-600 transition-colors duration-300 group-hover:text-reviuy-gray-400 dark:group-hover:text-reviuy-gray-400',
        quoteClassName
      )}
      aria-hidden="true"
    />

    <StarRatingDisplay rating={rating ?? 0} size={ratingSize} showLabel={false} className="mb-3" />

    <h3
      className={cn(manrope.className, 'mb-2 text-base font-semibold text-foreground line-clamp-2')}
    >
      {title}
    </h3>

    <p
      className={cn(
        manrope.className,
        'mb-4 flex-1 text-sm leading-relaxed text-muted-foreground line-clamp-3'
      )}
    >
      {description}
    </p>

    <div className="mt-auto flex items-center justify-between border-t border-reviuy-gray-200 dark:border-reviuy-gray-700 pt-4">
      {footer}
    </div>
  </article>
);
