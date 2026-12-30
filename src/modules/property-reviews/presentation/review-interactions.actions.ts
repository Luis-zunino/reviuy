'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import { revalidatePath } from 'next/cache';
import { VoteType } from '@/types/vote-type';
import {
  createVotePropertyReviewUseCase,
  createToggleFavoritePropertyReviewUseCase,
} from '../application';
import { SupabasePropertyReviewCommandRepository } from '../infrastructure/repositories/supabase-property-review-command.repository';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';

export const voteReviewAction = withActionErrors(
  async (reviewId: string, voteType: VoteType, path?: string) => {
    const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

    const votePropertyReviewUseCase = createVotePropertyReviewUseCase({
      getCurrentUserId,
      rateLimit,
      propertyReviewCommandRepository: new SupabasePropertyReviewCommandRepository(supabase),
    });

    const result = await votePropertyReviewUseCase({ reviewId, voteType });

    if (path) revalidatePath(path);

    return result;
  }
);

export const toggleFavoriteReviewAction = withActionErrors(async (reviewId: string) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const toggleFavoritePropertyReviewUseCase = createToggleFavoritePropertyReviewUseCase({
    getCurrentUserId,
    rateLimit,
    propertyReviewCommandRepository: new SupabasePropertyReviewCommandRepository(supabase),
  });

  return toggleFavoritePropertyReviewUseCase({ reviewId });
});
