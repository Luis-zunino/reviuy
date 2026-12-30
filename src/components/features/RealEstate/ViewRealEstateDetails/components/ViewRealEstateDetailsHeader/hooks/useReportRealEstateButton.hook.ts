import { useReportDialog } from '@/components/common/ReportDialog/hooks';
import {
  useHasUserReportedRealEstate,
  useReportRealEstate,
} from '@/modules/real-estates/presentation';
import type { UseReportRealEstateButtonProps } from './types';

const reportRealEstateReasons = [
  { value: 'fraud', label: 'Posible fraude o estafa' },
  { value: 'fake', label: 'Inmobiliaria falsa o inexistente' },
  { value: 'inappropriate', label: 'Comportamiento inapropiado' },
  { value: 'spam', label: 'Spam o contenido promocional' },
  { value: 'illegal', label: 'Actividad ilegal' },
  { value: 'poor_service', label: 'Mala praxis profesional' },
  { value: 'other', label: 'Otro motivo' },
];

export const useReportRealEstateButton = ({ realEstate }: UseReportRealEstateButtonProps) => {
  const { mutateAsync, isPending } = useReportRealEstate();
  const { data: hasReported } = useHasUserReportedRealEstate(realEstate?.id ?? undefined);
  const dialog = useReportDialog({
    sendReport: (values, options) =>
      mutateAsync({ real_estate_id: realEstate?.id ?? '', ...values }, options),
  });

  return {
    ...dialog,
    isPending,
    showReportedButton: true,
    hasReported,
    reportReasons: reportRealEstateReasons,
  };
};
