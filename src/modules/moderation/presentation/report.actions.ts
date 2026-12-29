'use server';

import {
  createReportReviewUseCase,
  createReportRealEstateUseCase,
  createReportRealEstateReviewUseCase,
} from '../application';
import { ResendReportNotifier, SupabaseModerationCommandRepository } from '../infrastructure';
import type { ReportActionResponse } from '../domain';
import { createServerActionDeps } from '@/shared/auth/create-server-action-deps.util';
import { createError } from '@/lib/errors';

export async function reportReviewAction(input: unknown): Promise<ReportActionResponse> {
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
}

export async function reportRealEstateAction(input: unknown): Promise<ReportActionResponse> {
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
}

export async function reportRealEstateReviewAction(input: unknown): Promise<ReportActionResponse> {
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
}
