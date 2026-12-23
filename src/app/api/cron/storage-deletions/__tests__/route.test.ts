import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteImage } from '@/lib/storage/delete-image';
import { GET } from '../route';

interface QueueRow {
  id: number;
  path: string;
  not_before: string;
}

// Cola en memoria: prueba el resultado (qué queda encolado), no las llamadas.
const db = vi.hoisted(() => ({ queue: [] as QueueRow[], reads: 0 }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/storage/delete-image', () => ({ deleteImage: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      select: () => {
        let dueBefore = '';
        const query = {
          lte: (_column: string, value: string) => {
            dueBefore = value;
            return query;
          },
          order: () => query,
          limit: async (size: number) => {
            db.reads += 1;
            const data = db.queue
              .filter((row) => row.not_before <= dueBefore)
              .sort((a, b) => a.not_before.localeCompare(b.not_before) || a.id - b.id)
              .slice(0, size);
            return { data, error: null };
          },
        };
        return query;
      },
      delete: () => ({
        in: async (_column: string, ids: number[]) => {
          db.queue = db.queue.filter(({ id }) => !ids.includes(id));
          return { error: null };
        },
      }),
      update: (values: Partial<QueueRow>) => ({
        in: async (_column: string, ids: number[]) => {
          db.queue = db.queue.map((row) => (ids.includes(row.id) ? { ...row, ...values } : row));
          return { error: null };
        },
      }),
    }),
  }),
}));

const run = (authorization = 'Bearer secreto') =>
  GET(new Request('http://localhost/api/cron/storage-deletions', { headers: { authorization } }));

const enqueue = (count: number, prefix: string, notBefore = '2026-01-01T00:00:00.000Z') => {
  const offset = db.queue.length;
  for (let i = 0; i < count; i += 1) {
    db.queue.push({ id: offset + i, path: `${prefix}${i}`, not_before: notBefore });
  }
};

describe('GET /api/cron/storage-deletions', () => {
  beforeEach(() => {
    vi.stubEnv('CRON_SECRET', 'secreto');
    vi.mocked(deleteImage).mockReset().mockResolvedValue(undefined);
    db.queue = [];
    db.reads = 0;
  });

  it('rejects requests without the secret, or when none is configured', async () => {
    expect((await run('')).status).toBe(401);
    expect((await run('Bearer otro')).status).toBe(401);

    vi.stubEnv('CRON_SECRET', '');
    expect((await run('Bearer ')).status).toBe(401);
    expect(db.reads).toBe(0);
  });

  it('drains more than one batch in a single run', async () => {
    enqueue(450, 'foto-');

    const response = await run();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: 450, failed: 0, drained: true });
    expect(db.queue).toEqual([]);
  });

  it('is not blocked by undeletable objects at the head of the queue', async () => {
    enqueue(200, 'rota-');
    enqueue(10, 'ok-', '2026-01-02T00:00:00.000Z');
    vi.mocked(deleteImage).mockImplementation(async (path) => {
      if (path.startsWith('rota-')) throw new Error('KeyTooLong');
    });

    const response = await run();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ deleted: 10, failed: 200, drained: true });
    // Cada una se intentó una sola vez y quedó postergada para otra corrida.
    expect(deleteImage).toHaveBeenCalledTimes(210);
    expect(db.queue).toHaveLength(200);
    expect(db.queue.every((row) => row.not_before > new Date().toISOString())).toBe(true);
  });

  it('dequeues paths with quotes and commas', async () => {
    enqueue(1, 'a",b');

    await run();

    expect(db.queue).toEqual([]);
  });

  it('leaves in-progress uploads alone', async () => {
    enqueue(1, 'subiendo-', new Date(Date.now() + 60_000).toISOString());

    expect(await (await run()).json()).toEqual({ deleted: 0, failed: 0, drained: true });
    expect(deleteImage).not.toHaveBeenCalled();
    expect(db.queue).toHaveLength(1);
  });
});
