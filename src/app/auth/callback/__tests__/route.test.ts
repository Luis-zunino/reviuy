import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { CURRENT_TERMS_VERSION } from '@/constants/legal-terms.constant';

const mockExchangeCodeForSession = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn().mockResolvedValue({
    auth: { exchangeCodeForSession: mockExchangeCodeForSession },
  }),
}));

const callbackRequest = (query = '') =>
  new NextRequest(`http://localhost:3000/auth/callback${query}`);

describe('GET /auth/callback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['?error=access_denied', 'cancelled'],
    ['?error=access_denied&error_code=otp_expired', 'expired'],
    ['', 'unknown'],
  ])('redirects to login with the reason when there is no code: %s', async (query, reason) => {
    const { GET } = await import('../route');

    const response = await GET(callbackRequest(query));

    expect(response.headers.get('location')).toBe(`http://localhost:3000/login?error=${reason}`);
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
  });

  it.each([
    ['pkce_code_verifier_not_found', 'other_browser'],
    ['bad_code_verifier', 'other_browser'],
    ['flow_state_expired', 'expired'],
    ['unexpected_failure', 'unknown'],
  ])('explains why the code exchange failed: %s', async (code, reason) => {
    mockExchangeCodeForSession.mockResolvedValue({ data: { user: null }, error: { code } });
    const { GET } = await import('../route');

    const response = await GET(callbackRequest('?code=x&redirectTo=%2Fprofile'));

    expect(response.headers.get('location')).toBe(
      `http://localhost:3000/login?error=${reason}&redirectTo=%2Fprofile`
    );
  });

  it('sends the email link to the confirmation step without spending it or exposing the token', async () => {
    const { GET } = await import('../route');

    const response = await GET(callbackRequest('?redirectTo=%2Fprofile&token_hash=pkce_abc'));

    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/auth/confirm?redirectTo=%2Fprofile'
    );
    expect(response.cookies.get('login_token_hash')).toMatchObject({
      value: 'pkce_abc',
      httpOnly: true,
      sameSite: 'lax',
      path: '/auth/confirm',
    });
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('redirects to home when the user accepted the current terms', async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { user: { user_metadata: { terms_version: CURRENT_TERMS_VERSION } } },
      error: null,
    });
    const { GET } = await import('../route');

    const response = await GET(callbackRequest('?code=valid'));

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('valid');
    expect(response.headers.get('location')).toBe('http://localhost:3000/home');
  });

  it.each([
    ['a first-time user', {}],
    ['a user with an outdated terms version', { terms_version: 'v0' }],
  ])('redirects %s to accept the terms', async (_label, metadata) => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { user: { user_metadata: metadata } },
      error: null,
    });
    const { GET } = await import('../route');

    const response = await GET(callbackRequest('?code=valid'));

    expect(response.headers.get('location')).toBe('http://localhost:3000/auth/accept-terms');
  });

  it.each([
    ['%2Fprofile', 'http://localhost:3000/auth/accept-terms?redirectTo=%2Fprofile'],
    ['https%3A%2F%2Fevil.com', 'http://localhost:3000/auth/accept-terms'],
    ['%2F%2Fevil.com', 'http://localhost:3000/auth/accept-terms'],
  ])('keeps only internal destinations: %s', async (redirectTo, location) => {
    mockExchangeCodeForSession.mockResolvedValue({ data: { user: {} }, error: null });
    const { GET } = await import('../route');

    const response = await GET(callbackRequest(`?code=valid&redirectTo=${redirectTo}`));

    expect(response.headers.get('location')).toBe(location);
  });
});
