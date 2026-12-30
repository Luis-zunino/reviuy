import { NextResponse, type NextRequest } from 'next/server';
import { PagesUrls } from '@/enums';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAuthCallbackError } from '@/shared/auth/auth-callback-error.util';
import {
  LOGIN_TOKEN_COOKIE,
  LOGIN_TOKEN_COOKIE_OPTIONS,
} from '@/shared/auth/login-token-cookie.constant';
import { getPostLoginPath } from '@/shared/auth/post-login-path.util';
import { REDIRECT_PARAM, withRedirectTo } from '@/shared/auth/redirect-path.util';

/**
 * Destino del enlace del email y de Google OAuth. Decide en un único lugar si el usuario
 * debe aceptar los términos vigentes y a dónde vuelve (`redirectTo`, siempre validado).
 *
 * - `token_hash`: enlace del email. Funciona en cualquier dispositivo; se confirma con un
 *   clic en /auth/confirm, que lo recibe en una cookie.
 * - `code`: Google, y los emails con la plantilla original de Supabase. Es PKCE: solo
 *   funciona en el navegador que inició el login.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const redirectTo = searchParams.get(REDIRECT_PARAM);
  const redirect = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const redirectToLoginWithError = (errorCode?: string | null) =>
    redirect(
      withRedirectTo(`${PagesUrls.LOGIN}?error=${getAuthCallbackError(errorCode)}`, redirectTo)
    );

  const tokenHash = searchParams.get('token_hash');

  if (tokenHash) {
    const response = redirect(withRedirectTo(PagesUrls.CONFIRM_LOGIN, redirectTo));
    response.cookies.set(LOGIN_TOKEN_COOKIE, tokenHash, {
      ...LOGIN_TOKEN_COOKIE_OPTIONS,
      secure: request.nextUrl.protocol === 'https:',
    });

    return response;
  }

  const code = searchParams.get('code');

  if (!code) {
    return redirectToLoginWithError(searchParams.get('error_code') ?? searchParams.get('error'));
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return redirectToLoginWithError(error?.code);
  }

  return redirect(getPostLoginPath(data.user, redirectTo));
}
