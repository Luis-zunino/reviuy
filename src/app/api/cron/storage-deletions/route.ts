import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createError } from '@/lib/errors';
import { deleteImage } from '@/lib/storage/delete-image';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { withErrorHandler } from '../../_utils/with-error-handler.util';

export const maxDuration = 60;

const BATCH_SIZE = 50;
/** Deja margen para terminar la tanda en curso antes de maxDuration. */
const TIME_BUDGET_MS = 40_000;
const RETRY_DELAY_MS = 60 * 60 * 1000;

const sha256 = (value: string) => createHash('sha256').update(value).digest();

const isAuthorized = (req: Request) => {
  const secret = process.env.CRON_SECRET;
  // Sin secreto configurado se rechaza todo: el endpoint nunca queda abierto.
  if (!secret) return false;

  return timingSafeEqual(
    sha256(req.headers.get('authorization') ?? ''),
    sha256(`Bearer ${secret}`)
  );
};

/** Borra de R2 los objetos encolados en storage_deletions. Lo invoca Vercel Cron (vercel.json). */
export async function GET(req: Request) {
  return withErrorHandler(async () => {
    if (!isAuthorized(req)) {
      throw createError('UNAUTHORIZED', 'No autorizado');
    }

    const supabase = createSupabaseAdminClient();
    const startedAt = Date.now();
    // Fijo durante la corrida: lo que falla se posterga más allá y no se reintenta en bucle.
    const dueBefore = new Date(startedAt).toISOString();
    let deleted = 0;
    let failed = 0;
    let isDrained = false;

    while (!isDrained && Date.now() - startedAt < TIME_BUDGET_MS) {
      const { data: pending, error } = await supabase
        .from('storage_deletions')
        .select('id, path')
        .lte('not_before', dueBefore)
        .order('not_before', { ascending: true })
        .order('id', { ascending: true })
        .limit(BATCH_SIZE);

      if (error) {
        throw createError('INTERNAL_ERROR', 'No se pudo leer la cola de borrado.');
      }

      // Borrar en R2 un objeto inexistente no da error, así que reintentar es seguro.
      const results = await Promise.allSettled(pending.map(({ path }) => deleteImage(path)));
      const idsByStatus = (status: 'fulfilled' | 'rejected') =>
        pending.filter((_, index) => results[index].status === status).map(({ id }) => id);
      const deletedIds = idsByStatus('fulfilled');
      const failedIds = idsByStatus('rejected');

      if (deletedIds.length > 0) {
        const { error: dequeueError } = await supabase
          .from('storage_deletions')
          .delete()
          .in('id', deletedIds);

        if (dequeueError) {
          throw createError('INTERNAL_ERROR', 'No se pudo actualizar la cola de borrado.');
        }
      }

      if (failedIds.length > 0) {
        // Se postergan para que no tapen al resto de la cola.
        const { error: postponeError } = await supabase
          .from('storage_deletions')
          .update({ not_before: new Date(Date.now() + RETRY_DELAY_MS).toISOString() })
          .in('id', failedIds);

        if (postponeError) {
          throw createError('INTERNAL_ERROR', 'No se pudo actualizar la cola de borrado.');
        }
      }

      deleted += deletedIds.length;
      failed += failedIds.length;
      isDrained = pending.length < BATCH_SIZE;
    }

    // 500 si algo falló, para que el cron figure como fallido y se note.
    return NextResponse.json(
      { deleted, failed, drained: isDrained },
      { status: failed > 0 ? 500 : 200 }
    );
  });
}
