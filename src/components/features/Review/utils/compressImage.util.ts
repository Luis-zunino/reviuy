import { MAX_IMAGE_DIMENSION } from '@/constants/review-images.constants';

const JPEG_QUALITY = 0.85;

/**
 * Reduce la imagen en el navegador antes de subirla: ahorra datos móviles y evita
 * el tope de tamaño de las server actions. Devuelve JPEG porque Safari no sabe
 * codificar WebP desde un canvas; el servidor la convierte luego a WebP.
 */
export const compressImage = async (file: File): Promise<File> => {
  // Aplica por defecto la orientación EXIF.
  const bitmap = await createImageBitmap(file);

  try {
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas no disponible');

    // JPEG no tiene transparencia: sin fondo, un PNG transparente quedaría negro.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
    });
    if (!blob) throw new Error('No se pudo comprimir la imagen');

    return new File([blob], `${file.name.replace(/\.[^/.]+$/, '')}.jpg`, { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
};
