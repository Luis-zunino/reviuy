'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { withRateLimit } from '@/lib/redis';
import { createError } from '@/lib/errors';
import { buildSiteUrl } from '@/lib/site-url';
import { AUTH_CALLBACK_ERRORS } from './auth-callback-errors.constant';
import { getClientIp } from './get-client-ip.util';
import { LOGIN_TOKEN_COOKIE } from './login-token-cookie.constant';
import { getPostLoginPath } from './post-login-path.util';
import { getSafeRedirectPath, REDIRECT_PARAM } from './redirect-path.util';

// GoTrue solo acepta redirect_to ABSOLUTOS que coincidan con site_url o la
// allowlist; una ruta relativa se ignora y el link cae en la raíz del sitio,
// salteando /auth/callback (y con él la verificación de términos).
// Siempre lleva query: la plantilla del email le agrega `&token_hash=...`.
const getAuthCallbackUrl = (redirectTo: unknown) =>
  buildSiteUrl(
    `/auth/callback?${REDIRECT_PARAM}=${encodeURIComponent(getSafeRedirectPath(redirectTo))}`
  );

// Las server actions reciben argumentos arbitrarios: se valida en el servidor
// aunque el formulario ya valide en el cliente.
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const signInWithEmailServer = withActionErrors(
  async (email: string, redirectTo?: string) => {
    const parsedEmail = emailSchema.safeParse(email);

    if (!parsedEmail.success) {
      throw createError('INVALID_INPUT', 'El formato del email es inválido');
    }

    const normalizedEmail = parsedEmail.data;
    const supabase = await createSupabaseServerClient();

    await withRateLimit(`auth:email:${normalizedEmail}`, 'auth_email');

    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: getAuthCallbackUrl(redirectTo),
      },
    });

    if (error) {
      if (error.status === 429) throw createError('RATE_LIMIT');
      throw error;
    }

    return { success: true };
  }
);

export const confirmEmailLoginServer = withActionErrors(async (redirectTo?: string) => {
  const tokenHash = (await cookies()).get(LOGIN_TOKEN_COOKIE)?.value;

  if (!tokenHash) throw createError('INVALID_INPUT', AUTH_CALLBACK_ERRORS.expired);

  const supabase = await createSupabaseServerClient();

  // 'email' cubre tanto el alta (confirmación) como el login de un usuario existente.
  const { data, error } = await supabase.auth.verifyOtp({
    type: 'email',
    token_hash: tokenHash,
  });

  if (error?.status === 429) throw createError('RATE_LIMIT');

  if (error?.code === 'otp_expired' || error?.status === 403) {
    throw createError('INVALID_INPUT', AUTH_CALLBACK_ERRORS.expired);
  }

  if (error) throw error;
  if (!data.user) throw new Error('verifyOtp no devolvió el usuario');

  // La cookie no se borra: el token ya no sirve, y sin ella Next recargaría /auth/confirm
  // y mandaría al login antes de navegar al destino.
  return { path: getPostLoginPath(data.user, redirectTo) };
});

export const signInWithGoogleServer = withActionErrors(async (redirectTo?: string) => {
  const supabase = await createSupabaseServerClient();

  // Clave por IP: con una clave global, un solo cliente agotaba el cupo y
  // bloqueaba el login con Google para todos los usuarios.
  await withRateLimit(`auth:google:${await getClientIp()}`, 'auth_oauth');

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getAuthCallbackUrl(redirectTo),
    },
  });

  if (error) {
    throw error;
  }

  if (!data.url) {
    throw new Error('No se pudo obtener la URL de autenticación de Google');
  }

  return { url: data.url };
});

export async function signOutServer(): Promise<{ success: boolean }> {
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }

  return { success: true };
}
