import 'server-only';
import { createError } from '@/lib/errors';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const RESERVATION_MS = 60 * 60 * 1000;

/**
 * Programa el borrado de un objeto que está por subirse. Guardar su fila en
 * review_images cancela la reserva (trigger de la migración 002); si el proceso
 * muere antes, el cron borra el objeto huérfano.
 */
export async function reserveUpload(path: string): Promise<void> {
  const { error } = await createSupabaseAdminClient()
    .from('storage_deletions')
    .insert({
      path,
      is_reservation: true,
      not_before: new Date(Date.now() + RESERVATION_MS).toISOString(),
    });

  if (error) {
    throw createError('INTERNAL_ERROR', 'No se pudo preparar la subida de la imagen.');
  }
}
