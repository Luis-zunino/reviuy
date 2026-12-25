'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import type { ReviewGalleryProps } from './types';

/**
 * Fotos de la reseña, ampliables en un diálogo. Se sirven sin el optimizador de
 * Next (`unoptimized`): ya están en WebP a 1600 px y así no consumen su cuota.
 */
export const ReviewGallery = ({ images = [] }: ReviewGalleryProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const openImage = openIndex === null ? undefined : images[openIndex];

  const move = (step: number) => {
    setOpenIndex((current) =>
      current === null ? current : (current + step + images.length) % images.length
    );
  };

  return (
    <Card className="shadow-sm border-border/50">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold text-foreground">Fotos</CardTitle>
      </CardHeader>
      <Separator />
      <CardContent className="pt-6">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={`Ampliar foto ${index + 1} de ${images.length}`}
                className="relative block aspect-square w-full cursor-pointer overflow-hidden rounded-lg bg-muted focus:outline-none focus:ring-4 focus:ring-ring/50"
              >
                <Image src={image.url} alt="" fill unoptimized className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      </CardContent>

      <Dialog open={Boolean(openImage)} onOpenChange={(open) => !open && setOpenIndex(null)}>
        <DialogContent
          className="max-w-4xl"
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') move(-1);
            if (event.key === 'ArrowRight') move(1);
          }}
        >
          <DialogTitle>Fotos de la reseña</DialogTitle>
          <DialogDescription aria-live="polite">
            Foto {(openIndex ?? 0) + 1} de {images.length}
          </DialogDescription>
          {openImage ? (
            <div className="relative h-[65vh] w-full">
              <Image
                key={openImage.id}
                src={openImage.url}
                alt={`Foto ${(openIndex ?? 0) + 1} de la reseña`}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
          ) : null}
          {images.length > 1 ? (
            <div className="flex justify-between">
              <Button type="button" variant="outline" size="sm" onClick={() => move(-1)}>
                <ChevronLeft className="size-4" aria-hidden />
                Anterior
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => move(1)}>
                Siguiente
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
