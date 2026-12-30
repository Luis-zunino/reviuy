'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import {
  createCreatePropertyReviewUseCase,
  createUpdatePropertyReviewUseCase,
  createDeletePropertyReviewUseCase,
} from '../application';
import { SupabasePropertyReviewCommandRepository } from '../infrastructure/repositories/supabase-property-review-command.repository';
import type { CreatePropertyReviewInput } from '../domain';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';

export const createReviewAction = withActionErrors(async (input: CreatePropertyReviewInput) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const createPropertyReviewUseCase = createCreatePropertyReviewUseCase({
    getCurrentUserId,
    rateLimit,
    propertyReviewCommandRepository: new SupabasePropertyReviewCommandRepository(supabase),
  });

  return createPropertyReviewUseCase(input);
});

export const updateReviewAction = withActionErrors(
  async (reviewId: string, updateData: unknown) => {
    const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

    const updatePropertyReviewUseCase = createUpdatePropertyReviewUseCase({
      getCurrentUserId,
      rateLimit,
      propertyReviewCommandRepository: new SupabasePropertyReviewCommandRepository(supabase),
    });

    return updatePropertyReviewUseCase({
      reviewId,
      ...(updateData as Record<string, unknown>),
    });
  }
);

export const deleteReviewAction = withActionErrors(async (reviewId: string) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const deletePropertyReviewUseCase = createDeletePropertyReviewUseCase({
    getCurrentUserId,
    rateLimit,
    propertyReviewCommandRepository: new SupabasePropertyReviewCommandRepository(supabase),
  });

  return deletePropertyReviewUseCase({ reviewId });
});
