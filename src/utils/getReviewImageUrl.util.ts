/**
 * URL pública de una foto a partir de su path. No se usa la columna `url`: el dueño
 * de la reseña puede escribirla por REST y apuntarla a una imagen externa.
 * NEXT_PUBLIC_R2_PUBLIC_URL se completa en next.config.ts con R2_PUBLIC_URL.
 */
export const getReviewImageUrl = (path: string): string | null => {
  const baseUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
  if (!baseUrl) return null;

  return `${baseUrl.replace(/\/$/, '')}/${path}`;
};
