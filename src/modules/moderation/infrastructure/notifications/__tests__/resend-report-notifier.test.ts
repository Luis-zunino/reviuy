import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'react-email';
import { ResendReportNotifier } from '../resend-report-notifier';

const mockSendEmail = vi.hoisted(() => vi.fn());
vi.mock('@/app/api/_utils', () => ({ sendEmail: mockSendEmail }));

const createNotifier = (realEstate: { name: string } | null = null, email?: string) => {
  const maybeSingle = vi.fn().mockResolvedValue({ data: realEstate, error: null });
  const supabase = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }) };
  return new ResendReportNotifier(supabase as any, email);
};

// Renderiza las plantillas reales, en HTML y en texto plano (usa html-to-text/domutils).
const sentEmail = async () => {
  const { react, ...rest } = mockSendEmail.mock.calls[0][0];
  return { ...rest, html: await render(react), text: await render(react, { plainText: true }) };
};

describe('ResendReportNotifier', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('CONTACT_EMAIL', 'moderacion@reviuy.qa');
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(['review', 'real-estate-review'] as const)('envía el email de %s', async (type) => {
    await createNotifier(null, 'user@reviuy.qa').notify({
      type,
      targetId: 'id-1',
      reason: 'spam',
      description: 'Contenido engañoso',
    });

    const email = await sentEmail();
    expect(email.to).toEqual(['moderacion@reviuy.qa']);
    expect(email.replyTo).toBe('user@reviuy.qa');
    expect(email.subject).toContain('id-1');
    for (const body of [email.html, email.text]) {
      expect(body).toContain('id-1');
      expect(body).toContain('spam');
      expect(body).toContain('Contenido engañoso');
    }
  });

  it('usa el nombre de la inmobiliaria guardado en la base', async () => {
    await createNotifier({ name: 'Inmobiliaria Test' }).notify({
      type: 'real-estate',
      targetId: 'id-1',
      reason: 'fraud',
    });

    const email = await sentEmail();
    expect(email.subject).toBe('Se ha reportado a: Inmobiliaria Test (id-1)');
    expect(email.text).toContain('Sin descripción');
  });

  it('usa el ID si no encuentra la inmobiliaria', async () => {
    await createNotifier().notify({ type: 'real-estate', targetId: 'id-1', reason: 'fraud' });

    expect(mockSendEmail.mock.calls[0][0].subject).toBe('Se ha reportado a: id-1');
  });

  it('falla de forma explícita si falta CONTACT_EMAIL', async () => {
    vi.stubEnv('CONTACT_EMAIL', '');

    await expect(
      createNotifier().notify({ type: 'review', targetId: 'id-1', reason: 'spam' })
    ).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
    expect(mockSendEmail).not.toHaveBeenCalled();
  });
});
