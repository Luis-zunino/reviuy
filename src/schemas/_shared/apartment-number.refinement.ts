import { z } from 'zod';
import { textValidationRefinement } from './text-validation.refinement';

const MIN_PHONE_DIGITS = 7;

/**
 * El apartamento es público. Con 7 dígitos o más, sin importar los separadores, es un
 * teléfono o una cédula. Tampoco admite insultos. Misma regla que create_review/update_review en la base.
 */
export const apartmentNumberRefinement = (
  value: string | null | undefined,
  ctx: z.RefinementCtx
) => {
  if ((value ?? '').replace(/\D/g, '').length >= MIN_PHONE_DIGITS) {
    ctx.addIssue({
      code: 'custom',
      message: 'El número de apartamento no puede ser un teléfono o documento',
    });
    return;
  }

  textValidationRefinement(value ?? undefined, ctx);
};
