import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createError } from '@/lib/errors';
import type { Database } from '@/types/supabase';

/** Cliente con service_role: ignora RLS. Solo para procesos del servidor sin usuario. */
export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw createError(
      'INTERNAL_ERROR',
      'Configuración del servidor incompleta para operaciones de administrador.'
    );
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
