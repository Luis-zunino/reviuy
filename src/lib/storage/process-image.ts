import 'server-only';
import sharp from 'sharp';
import { MAX_IMAGE_DIMENSION } from '@/constants/review-images.constants';
import { createError } from '@/lib/errors';

interface ProcessImageInput {
  buffer: Buffer;
  filename: string;
  maxWidth?: number;
  quality?: number;
}

interface ProcessImageOutput {
  buffer: Buffer;
  filename: string;
  contentType: 'image/webp';
}

const DEFAULT_QUALITY = 80;
// Un archivo chico puede descomprimirse a miles de megapíxeles y agotar la memoria.
const MAX_INPUT_PIXELS = 50_000_000;
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);

export async function processImageForUpload(input: ProcessImageInput): Promise<ProcessImageOutput> {
  const maxDimension = input.maxWidth ?? MAX_IMAGE_DIMENSION;
  let processedBuffer: Buffer;

  try {
    const image = sharp(input.buffer, { limitInputPixels: MAX_INPUT_PIXELS });

    // El MIME lo declara el cliente: el formato real se comprueba con el contenido.
    const { format } = await image.metadata();
    if (!format || !ALLOWED_FORMATS.has(format)) {
      throw new Error(`Formato no permitido: ${format}`);
    }

    // sharp descarta los metadatos (EXIF, GPS) por defecto; rotate() aplica antes la orientación.
    processedBuffer = await image
      .rotate()
      .resize({
        width: maxDimension,
        height: maxDimension,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({
        quality: input.quality ?? DEFAULT_QUALITY,
        effort: 5,
      })
      .toBuffer();
  } catch {
    throw createError('INVALID_INPUT', 'No pudimos procesar la imagen. Probá con otro archivo.');
  }

  const safeFilename = input.filename.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9-_]/g, '-');
  const outputFilename = `${safeFilename || 'image'}.webp`;

  return {
    buffer: processedBuffer,
    filename: outputFilename,
    contentType: 'image/webp',
  };
}
