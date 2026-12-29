import { z } from 'zod';
import { textValidator } from '@/utils/textValidation.util';

/**
 * Para direcciones: solo datos de contacto. No se filtran insultos porque hay calles
 * reales que coinciden con la lista (p. ej. "Concha").
 */
export const contactDataRefinement = (value: string | null | undefined, ctx: z.RefinementCtx) => {
  if (!value || !textValidator.hasContactData(value)) return;

  ctx.addIssue({
    code: 'custom',
    message: 'La dirección no puede incluir teléfonos, documentos ni correos',
  });
};
