import { describe, expect, it, vi } from 'vitest';
import { reserveUpload } from '../reserve-upload';

const insert = vi.hoisted(() => vi.fn());

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: () => ({ from: () => ({ insert }) }),
}));

describe('reserveUpload', () => {
  it('schedules the deletion in the future', async () => {
    insert.mockResolvedValue({ error: null });

    await reserveUpload('reviews/a.webp');

    const [row] = insert.mock.calls[0];
    expect(row.path).toBe('reviews/a.webp');
    expect(row.is_reservation).toBe(true);
    expect(Date.parse(row.not_before)).toBeGreaterThan(Date.now() + 30 * 60 * 1000);
  });

  it('fails when the reservation cannot be stored', async () => {
    insert.mockResolvedValue({ error: { message: 'x' } });

    await expect(reserveUpload('a')).rejects.toThrow('No se pudo preparar la subida');
  });
});
