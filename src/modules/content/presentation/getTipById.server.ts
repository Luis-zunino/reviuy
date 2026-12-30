import 'server-only';
import type { Tip } from '@/types/article';
import { tips } from '../data/tips.data';
import { tipContents } from '../data/tips.mock';

/** Tip completo, o undefined si no existe. */
export const getTipById = (id: string): Tip | undefined => {
  const summary = tips.find((tip) => tip.id === id);
  const detail = tipContents.find((tip) => tip.id === id);

  return summary && detail ? { ...summary, content: detail.content } : undefined;
};
