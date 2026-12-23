import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';
import { createGetHomeHighlightsQuery } from '../application/queries/get-home-highlights.query';
import type { HomeHighlights } from '../domain';
import { SupabaseHomeHighlightsRepository } from '../infrastructure/repositories/supabase-home-highlights.repository';

/**
 * Datos reales de la home, o null si la base no responde: la home se muestra sin
 * esas secciones en lugar de fallar (también en builds sin base, como el de CI).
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
    console.error('No se pudieron cargar los datos de la home:', error);
    return null;
  }
}
