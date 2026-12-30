import { PagesUrls } from '@/enums/pagesUrls.enum';
import { getSafeRedirectPath, withRedirectTo } from './redirect-path.util';
import { hasAcceptedCurrentTerms } from './terms.util';

/** A dónde va el usuario recién autenticado: los términos, si le faltan, o su destino. */
export const getPostLoginPath = (
  user: Parameters<typeof hasAcceptedCurrentTerms>[0],
  redirectTo: unknown
): string =>
  hasAcceptedCurrentTerms(user)
    ? getSafeRedirectPath(redirectTo)
    : withRedirectTo(PagesUrls.ACCEPT_TERMS, redirectTo);
