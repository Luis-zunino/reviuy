import type { ReportActionResponse } from '@/modules/moderation/domain';

export interface ReportFormValues {
  reason: string;
  /** undefined si se dejó vacía. */
  description?: string;
}

export interface UseReportDialogProps {
  /** Envía el reporte. Debe pasar `options` a la mutación para avisar el resultado. */
  sendReport: (
    values: ReportFormValues,
    options: { onSuccess: (response: ReportActionResponse) => void }
  ) => Promise<unknown>;
}
