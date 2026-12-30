import { PagesUrls } from '@/enums/pagesUrls.enum';

export const REDIRECT_PARAM = 'redirectTo';

const INTERNAL_ORIGIN = 'http://internal';
// Volver al login o al flujo de auth dejaría al usuario en un loop.
const EXCLUDED_PATHS = /^\/(?:login|auth|api)(?:\/|$)/;

/**
 * Devuelve una ruta interna segura a la que volver tras iniciar sesión, o la home.
 * El valor viene de la URL: sin este control, un link armado podría llevar a otro sitio.
 */
export const getSafeRedirectPath = (value: unknown): string => {
  if (typeof value !== 'string' || !value.startsWith('/')) return PagesUrls.HOME;

  try {
    const url = new URL(value, INTERNAL_ORIGIN);
    // "/.//sitio.com" se normaliza a "//sitio.com", que el navegador toma como otro dominio.
    const isInternal = url.origin === INTERNAL_ORIGIN && !url.pathname.startsWith('//');

    return isInternal && !EXCLUDED_PATHS.test(url.pathname)
      ? `${url.pathname}${url.search}${url.hash}`
      : PagesUrls.HOME;
  } catch {
    return PagesUrls.HOME;
  }
};

/** Agrega `?redirectTo=` a una ruta. Se omite si el destino es la home, que es el default. */
export const withRedirectTo = (path: string, destination: unknown): string => {
  const safeDestination = getSafeRedirectPath(destination);
  if (safeDestination === PagesUrls.HOME || safeDestination === '/') return path;

  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}${REDIRECT_PARAM}=${encodeURIComponent(safeDestination)}`;
};

/** Destino pendiente en la URL actual (solo cliente). */
export const getCurrentRedirectPath = (): string =>
  getSafeRedirectPath(new URLSearchParams(globalThis.location.search).get(REDIRECT_PARAM));
