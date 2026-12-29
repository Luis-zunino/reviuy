import { afterEach, describe, expect, it, vi } from 'vitest';
import { getReviewImageUrl } from '../getReviewImageUrl.util';

describe('getReviewImageUrl', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(['https://img.example.com', 'https://img.example.com/'])('joins %s and path', (base) => {
    vi.stubEnv('NEXT_PUBLIC_R2_PUBLIC_URL', base);
    expect(getReviewImageUrl('reviews/N1/r/a.webp')).toBe(
      'https://img.example.com/reviews/N1/r/a.webp'
    );
  });

  it('returns null when R2 is not configured', () => {
    vi.stubEnv('NEXT_PUBLIC_R2_PUBLIC_URL', '');
    expect(getReviewImageUrl('a.webp')).toBeNull();
  });
});
