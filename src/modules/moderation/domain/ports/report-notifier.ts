export type ReportedContentType = 'review' | 'real-estate' | 'real-estate-review';

export interface ReportNotification {
  type: ReportedContentType;
  targetId: string;
  reason: string;
  description?: string;
}

export interface ReportNotifier {
  notify(report: ReportNotification): Promise<void>;
}
