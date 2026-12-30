'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import { createCreateRealEstateUseCase } from '../application';
import { CreateRealEstateInput } from '../domain';
import { SupabaseRealEstateCommandRepository } from '../infrastructure';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';

export const createRealEstateAction = withActionErrors(async (input: CreateRealEstateInput) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const createRealEstateUseCase = createCreateRealEstateUseCase({
    getCurrentUserId,
    rateLimit,
    repository: new SupabaseRealEstateCommandRepository(supabase),
  });

  return createRealEstateUseCase(input);
});
