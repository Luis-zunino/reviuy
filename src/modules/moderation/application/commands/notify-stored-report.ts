import { captureException } from '@sentry/nextjs';
import type { ReportActionResponse, ReportNotification, ReportNotifier } from '../../domain';

/**
 * Avisa al equipo de un reporte, solo si quedó guardado.
 *
 * Un fallo del email no se propaga: el reporte ya está en la base y un reintento
 * del usuario sería rechazado por duplicado. Se informa a Sentry para no perderlo.
 */
export async function notifyStoredReport(
  notifier: ReportNotifier,
  result: ReportActionResponse,
  report: ReportNotification
): Promise<void> {
  if (!result.success) return;

  try {
    await notifier.notify(report);
  } catch (error) {
    console.error(`[Moderation] No se pudo notificar el reporte (${report.type})`, error);
    captureException(error, { tags: { area: 'moderation', report_type: report.type } });
  }
}
