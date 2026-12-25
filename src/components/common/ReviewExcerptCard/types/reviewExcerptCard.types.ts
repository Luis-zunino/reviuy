import type { ComponentProps, ReactNode } from 'react';

export interface ReviewExcerptCardProps extends Omit<
  ComponentProps<'article'>,
  'title' | 'children'
> {
  /** Texto, o un enlace si el título navega. */
  title: ReactNode;
  description: string | null;
  rating: number | null;
  ratingSize?: 'sm' | 'md' | 'lg';
  /** Contenido del pie, repartido entre los dos extremos. */
  footer: ReactNode;
  /** Etiqueta en la esquina superior derecha. */
  cornerLabel?: string;
  /** Posición y tamaño de las comillas decorativas. */
  quoteClassName?: string;
}
