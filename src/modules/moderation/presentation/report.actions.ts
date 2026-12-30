'use server';

import { withActionErrors } from '@/shared/actions/with-action-errors.util';
import {
  createReportReviewUseCase,
  createReportRealEstateUseCase,
  createReportRealEstateReviewUseCase,
} from '../application';
import { ResendReportNotifier, SupabaseModerationCommandRepository } from '../infrastructure';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';

export const reportReviewAction = withActionErrors(async (input: unknown) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const reportReviewUseCase = createReportReviewUseCase({
    getCurrentUserId,
    rateLimit,
    repository: new SupabaseModerationCommandRepository(supabase),
    notifier: new ResendReportNotifier(supabase, user.email),
  });

  return reportReviewUseCase(input);
});

export const reportRealEstateAction = withActionErrors(async (input: unknown) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const reportRealEstateUseCase = createReportRealEstateUseCase({
    getCurrentUserId,
    rateLimit,
    repository: new SupabaseModerationCommandRepository(supabase),
    notifier: new ResendReportNotifier(supabase, user.email),
  });

  return reportRealEstateUseCase(input);
});

export const reportRealEstateReviewAction = withActionErrors(async (input: unknown) => {
  const { supabase, getCurrentUserId, rateLimit } = await createServerActionDeps();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw createError('UNAUTHORIZED', 'Debés iniciar sesión.');

  const reportRealEstateReviewUseCase = createReportRealEstateReviewUseCase({
    getCurrentUserId,
    rateLimit,
    repository: new SupabaseModerationCommandRepository(supabase),
    notifier: new ResendReportNotifier(supabase, user.email),
  });

  return reportRealEstateReviewUseCase(input);
});
