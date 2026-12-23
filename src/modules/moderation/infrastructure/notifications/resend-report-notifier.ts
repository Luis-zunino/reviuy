import { createElement, type ReactElement } from 'react';
import { sendEmail } from '@/app/api/_utils';
import {
  ReportRealEstateReviewTemplate,
  ReportRealEstateTemplate,
  ReportReviewTemplate,
} from '@/components/common/Emails';
import { createError } from '@/lib/errors';
import type { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ReportNotification, ReportNotifier } from '../../domain';

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export class ResendReportNotifier implements ReportNotifier {
  constructor(
    private readonly supabase: SupabaseServerClient,
    private readonly reporterEmail?: string
  ) {}

  async notify(report: ReportNotification): Promise<void> {
    const contactEmail = process.env.CONTACT_EMAIL;

    if (!contactEmail) {
      throw createError('INTERNAL_ERROR', 'Email de contacto no configurado.');
    }

    const { subject, react } = await this.buildEmail(report);

    await sendEmail({ to: [contactEmail], replyTo: this.reporterEmail, subject, react });
  }

  private async buildEmail(
    report: ReportNotification
  ): Promise<{ subject: string; react: ReactElement }> {
    const common = {
      reason: report.reason,
      message: report.description || 'Sin descripción',
      loginEmail: this.reporterEmail ?? 'sin email',
    };

    switch (report.type) {
      case 'review':
        return {
          subject: `Se ha reportado la opinión de la siguiente dirección: ${report.targetId}`,
          react: createElement(ReportReviewTemplate, { ...common, reviewUuid: report.targetId }),
        };
      case 'real-estate-review':
        return {
          subject: `Se ha reportado la opinion: ${report.targetId}`,
          react: createElement(ReportRealEstateReviewTemplate, {
            ...common,
            realEstateReviewUuid: report.targetId,
          }),
        };
      case 'real-estate': {
        const name = await this.getRealEstateName(report.targetId);
        return {
          subject: `Se ha reportado a: ${name}`,
          react: createElement(ReportRealEstateTemplate, { ...common, realEstateName: name }),
        };
      }
    }
  }

  // El nombre se lee de la base (no del cliente); si falla, el ID alcanza para moderar.
  private async getRealEstateName(id: string): Promise<string> {
    const { data } = await this.supabase
      .from('real_estates_public')
      .select('name')
      .eq('id', id)
      .maybeSingle();

    return data?.name ? `${data.name} (${id})` : id;
  }
}
