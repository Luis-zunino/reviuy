import { PagesUrls } from '@/enums/pagesUrls.enum';

/**
 * Lleva el token del enlace del email desde /auth/callback hasta /auth/confirm. En la URL
 * quedaría en el historial y en las grabaciones de Sentry, y sirve para entrar a la cuenta
 * hasta que se usa. El nombre incluye "token" para que Sentry también oculte la cookie.
 */
export const LOGIN_TOKEN_COOKIE = 'login_token_hash';

export const LOGIN_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  // Con "strict" no llegaría: la navegación empieza en el correo, que es otro sitio.
  sameSite: 'lax',
  path: PagesUrls.CONFIRM_LOGIN,
  // Lo mismo que dura el enlace.
  maxAge: 60 * 60,
} as const;
