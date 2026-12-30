/** Motivos con los que /auth/callback devuelve al login (`?error=`), y su mensaje. */
export const AUTH_CALLBACK_ERRORS = {
  expired: 'El enlace venció o ya fue usado. Pedí uno nuevo para iniciar sesión.',
  other_browser:
    'Abrí el enlace en el mismo navegador donde lo pediste, o pedí uno nuevo desde este.',
  cancelled: 'Cancelaste el inicio de sesión. Podés volver a intentarlo cuando quieras.',
  unknown: 'No pudimos iniciar tu sesión. Inténtalo de nuevo en unos minutos.',
} as const;

export type AuthCallbackError = keyof typeof AUTH_CALLBACK_ERRORS;
