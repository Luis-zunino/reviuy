import 'server-only';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';
import { createGetHomeHighlightsQuery } from '../application/queries/get-home-highlights.query';
import type { HomeHighlights } from '../domain';
import { SupabaseHomeHighlightsRepository } from '../infrastructure/repositories/supabase-home-highlights.repository';

/**
 * Datos reales de la home. Si la base no responde:
 * - en producción lanza el error, para que Next siga sirviendo la última versión buena
 *   en lugar de cachear la home vacía;
 * - en el build (el de CI no tiene base) y en desarrollo devuelve null y la home se
 *   muestra sin esas secciones.
 *
 * Usa un cliente anónimo sin cookies para que la página se pueda cachear.
 * No se exporta en el index del módulo porque lo importan componentes de cliente.
 */
export async function getHomeHighlights(): Promise<HomeHighlights | null> {
  try {
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    return await createGetHomeHighlightsQuery({
      homeHighlightsRepository: new SupabaseHomeHighlightsRepository(supabase),
    })();
  } catch (error) {
    const isServingProduction =
      process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD;
    if (isServingProduction) throw error;

    console.error('No se pudieron cargar los datos de la home:', error);
    return null;
  }
}
