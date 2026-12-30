'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import {
  createCreateRealEstateReviewUseCase,
  createUpdateRealEstateReviewUseCase,
  createDeleteRealEstateReviewUseCase,
} from '../application';
import { SupabaseRealEstateCommandRepository } from '../infrastructure';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';

export const createRealEstateReviewAction = withActionErrors(async (input: unknown) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const createRealEstateReviewUseCase = createCreateRealEstateReviewUseCase({
    getCurrentUserId,
    rateLimit,
    repository: new SupabaseRealEstateCommandRepository(supabase),
  });

  return createRealEstateReviewUseCase(input);
});

export const updateRealEstateReviewAction = withActionErrors(
  async (reviewId: string, updateData: unknown) => {
    const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

    const updateRealEstateReviewUseCase = createUpdateRealEstateReviewUseCase({
      getCurrentUserId,
      rateLimit,
      repository: new SupabaseRealEstateCommandRepository(supabase),
    });

    return updateRealEstateReviewUseCase({
      reviewId,
      ...(updateData as Record<string, unknown>),
    });
  }
);

export const deleteRealEstateReviewAction = withActionErrors(async (reviewId: string) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const deleteRealEstateReviewUseCase = createDeleteRealEstateReviewUseCase({
    getCurrentUserId,
    rateLimit,
    repository: new SupabaseRealEstateCommandRepository(supabase),
  });

  return deleteRealEstateReviewUseCase({ reviewId });
});
