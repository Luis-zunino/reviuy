import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendEmail } from '../sendEmail.util';

const mockSend = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: mockSend };
  },
}));

const send = (subject = 'Asunto') =>
  sendEmail({ to: ['equipo@reviuy.qa'], subject, react: createElement('p') });

describe('sendEmail', () => {
  beforeEach(() => {
    mockSend.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('FROM_EMAIL', 'no-reply@reviuy.qa');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('deja el asunto en una sola línea', async () => {
    await send('Se ha reportado a: Inmo\r\nX\tSur ');

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({ subject: 'Se ha reportado a: Inmo X Sur' })
    );
  });

  it('lanza un Error real, con la causa original, si Resend rechaza el envío', async () => {
    const cause = { name: 'validation_error', message: 'Invalid from', statusCode: 422 };
    mockSend.mockResolvedValue({ data: null, error: cause });

    const error = await send().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({ message: 'Resend (validation_error): Invalid from', cause });
  });
});
