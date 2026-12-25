export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGES_PER_REVIEW = 5;
/** Archivo original elegido por el usuario; se comprime en el navegador antes de subirlo. */
export const MAX_SELECTED_FILE_SIZE_BYTES = 15 * 1024 * 1024;
/**
 * Archivo que recibe el servidor, ya comprimido. Debe quedar por debajo de
 * `serverActions.bodySizeLimit` (next.config.ts) y del tope de ~4,5 MB de Vercel.
 */
export const MAX_INPUT_FILE_SIZE_BYTES = 3.5 * 1024 * 1024;
export const MAX_OUTPUT_FILE_SIZE_BYTES = 2 * 1024 * 1024;
/** Lado mayor de la imagen guardada, en píxeles. */
export const MAX_IMAGE_DIMENSION = 1600;
