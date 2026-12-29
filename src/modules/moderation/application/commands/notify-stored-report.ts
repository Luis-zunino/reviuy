import { captureException, flush } from '@sentry/nextjs';
import { after } from 'next/server';
import type { ReportActionResponse, ReportNotification, ReportNotifier } from '../../domain';

const SENTRY_FLUSH_TIMEOUT_MS = 2000;

/**
 * Avisa al equipo de un reporte, solo si quedó guardado.
 *
 * El email sale después de responder: el usuario no lo espera y la función sigue
 * viva hasta que termina. Un fallo no se propaga (el reporte ya está en la base y
 * un reintento sería rechazado por duplicado): se informa a Sentry, con `flush`
 * para que el evento salga antes de que la función se detenga.
 */
export function notifyStoredReport(
  notifier: ReportNotifier,
  result: ReportActionResponse,
  report: ReportNotification
): void {
  if (!result.success) return;

  after(async () => {
    try {
      await notifier.notify(report);
    } catch (error) {
      console.error(`[Moderation] No se pudo notificar el reporte (${report.type})`, error);
      captureException(error, { tags: { area: 'moderation', report_type: report.type } });
      await flush(SENTRY_FLUSH_TIMEOUT_MS);
    }
  });
}
