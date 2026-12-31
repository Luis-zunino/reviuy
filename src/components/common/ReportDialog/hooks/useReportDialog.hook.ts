import React, { useState } from 'react';
import { toast } from 'sonner';
import { validateText } from '@/utils/textValidation.util';
import type { UseReportDialogProps } from './types';

/**
 * Estado y envío del diálogo de reporte. Lo comparten reseñas, inmobiliarias y reseñas
 * de inmobiliarias; cada una aporta su mutación, sus motivos y si ya se reportó.
 */
export const useReportDialog = ({ sendReport }: UseReportDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [description, setDescription] = useState('');

  const closeAndReset = () => {
    setIsOpen(false);
    setSelectedReason('');
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedReason) {
      return;
    }

    const trimmedDescription = description.trim();

    if (trimmedDescription) {
      const validation = validateText(description);
      if (!validation.isValid) {
        toast.error(validation.message || 'El texto contiene contenido no permitido');
        return;
      }
    }

    await sendReport(
      { reason: selectedReason, description: trimmedDescription || undefined },
      {
        onSuccess: ({ success, message, error }) => {
          if (success) {
            toast.success(message || 'Reporte enviado');
            closeAndReset();
          } else {
            toast.error(error || 'Error al enviar el reporte');
          }
        },
      }
    );
  };

  return {
    isOpen,
    onOpenChange: setIsOpen,
    onSubmit: handleSubmit,
    selectedReason,
    onReasonChange: setSelectedReason,
    description,
    onDescriptionChange: setDescription,
    onCancel: closeAndReset,
  };
};
