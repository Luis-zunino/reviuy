import { describe, expect, it } from 'vitest';
import { getSafeRedirectPath, withRedirectTo } from '../redirect-path.util';

describe('getSafeRedirectPath', () => {
  it.each(['/profile', '/review/create', '/explorar?q=pocitos&page=2', '/tips/1#costos'])(
    'keeps internal paths: %s',
    (path) => {
      expect(getSafeRedirectPath(path)).toBe(path);
    }
  );

  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    '\\\\evil.com',
    '/\t/evil.com',
    '/.//evil.com',
    '/a/..//evil.com',
    'javascript:alert(1)',
    ' /profile',
    'profile',
    '',
    null,
    undefined,
    ['/profile'],
  ])('falls back to home for unsafe values: %j', (value) => {
    expect(getSafeRedirectPath(value)).toBe('/home');
  });

  it.each(['/login', '/login?redirectTo=/login', '/auth/accept-terms', '/auth/callback', '/api/x'])(
    'does not return to the auth flow: %s',
    (path) => {
      expect(getSafeRedirectPath(path)).toBe('/home');
    }
  );
});

describe('withRedirectTo', () => {
  it('adds the encoded destination', () => {
    expect(withRedirectTo('/login', '/explorar?q=a&b=c')).toBe(
      '/login?redirectTo=%2Fexplorar%3Fq%3Da%26b%3Dc'
    );
    expect(withRedirectTo('/login?error=expired', '/profile')).toBe(
      '/login?error=expired&redirectTo=%2Fprofile'
    );
  });

  it.each(['/home', '/', '//evil.com', null])('omits it when it is the default: %j', (value) => {
    expect(withRedirectTo('/login', value)).toBe('/login');
  });
});
