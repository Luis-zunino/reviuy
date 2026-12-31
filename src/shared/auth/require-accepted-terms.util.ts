import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { PagesUrls } from '@/enums';
import { hasAcceptedCurrentTerms } from './terms.util';

/**
 * Para server actions que crean o modifican contenido: si el usuario no aceptó los
 * términos vigentes, lo lleva a la pantalla de aceptación. El middleware no cubre estas
 * llamadas porque no redirige POST. Borrar contenido propio no lo exige.
 *
 * La base lo vuelve a controlar (require_current_terms), así que olvidarlo acá no abre un hueco.
 */
export const requireAcceptedTerms = (user: User): void => {
  if (!hasAcceptedCurrentTerms(user)) {
    redirect(PagesUrls.ACCEPT_TERMS);
  }
};
