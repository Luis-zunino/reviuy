// @vitest-environment jsdom
import type { FormEvent } from 'react';
import { act, renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportActionResponse } from '@/modules/moderation/domain';
import { useReportDialog } from '../useReportDialog.hook';
import type { UseReportDialogProps } from '../types';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const submitEvent = { preventDefault: vi.fn() } as unknown as FormEvent;

const setup = (response: ReportActionResponse = { success: true, message: 'Listo' }) => {
  const sendReport = vi.fn<UseReportDialogProps['sendReport']>(async (_values, { onSuccess }) =>
    onSuccess(response)
  );
  const { result } = renderHook(() => useReportDialog({ sendReport }));
  const fill = (reason: string, description = '') =>
    act(() => {
      result.current.onOpenChange(true);
      result.current.onReasonChange(reason);
      result.current.onDescriptionChange(description);
    });
  const submit = () => act(async () => result.current.onSubmit(submitEvent));

  return { result, sendReport, fill, submit };
};

describe('useReportDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no envía sin motivo', async () => {
    const { sendReport, submit } = setup();

    await submit();

    expect(sendReport).not.toHaveBeenCalled();
  });

  it('envía la descripción sin espacios sobrantes, avisa y cierra', async () => {
    const { result, sendReport, fill, submit } = setup();

    fill('spam', '  Es publicidad  ');
    await submit();

    expect(sendReport.mock.calls[0][0]).toEqual({ reason: 'spam', description: 'Es publicidad' });
    expect(toast.success).toHaveBeenCalledWith('Listo');
    expect(result.current).toMatchObject({ isOpen: false, selectedReason: '', description: '' });
  });

  it('una descripción en blanco se envía como undefined', async () => {
    const { sendReport, fill, submit } = setup();

    fill('spam', '   ');
    await submit();

    expect(sendReport.mock.calls[0][0]).toEqual({ reason: 'spam', description: undefined });
  });

  it('rechaza una descripción con datos personales', async () => {
    const { result, sendReport, fill, submit } = setup();

    fill('spam', 'Llamar al 099123456');
    await submit();

    expect(sendReport).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
    expect(result.current.isOpen).toBe(true);
  });

  it('si el servidor lo rechaza, muestra el error y conserva lo escrito', async () => {
    const { result, fill, submit } = setup({ success: false, message: '', error: 'Ya reportada' });

    fill('spam', 'Es publicidad');
    await submit();

    expect(toast.error).toHaveBeenCalledWith('Ya reportada');
    expect(result.current).toMatchObject({
      isOpen: true,
      selectedReason: 'spam',
      description: 'Es publicidad',
    });
  });
});
