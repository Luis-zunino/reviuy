import { CURRENT_TERMS_VERSION } from '@/constants/legal-terms.constant';

/**
 * Única regla para decidir si el usuario aceptó los términos vigentes. La usan el
 * callback de auth, el middleware, las server actions y la pantalla de aceptación: si
 * divergen, un usuario puede quedar en loop entre /home y /auth/accept-terms.
 *
 * Solo cuenta `app_metadata.terms_version`, que firma el servidor con service role
 * (acceptTermsAction). `user_metadata` lo puede editar el propio usuario con la anon key.
 */
interface AuthMetadataBag {
  app_metadata?: Record<string, unknown> | null;
}

export const hasAcceptedCurrentTerms = (userOrClaims?: AuthMetadataBag | null): boolean =>
  userOrClaims?.app_metadata?.terms_version === CURRENT_TERMS_VERSION;
