import type { AuthCallbackError } from './auth-callback-errors.constant';

const EXPIRED_CODES = new Set(['otp_expired', 'flow_state_expired', 'flow_state_not_found']);
const OTHER_BROWSER_CODES = new Set(['pkce_code_verifier_not_found', 'bad_code_verifier']);

/** Traduce el código de error de Supabase Auth (o de Google) al motivo que ve el usuario. */
export const getAuthCallbackError = (code?: string | null): AuthCallbackError => {
  if (!code) return 'unknown';
  if (EXPIRED_CODES.has(code)) return 'expired';
  if (OTHER_BROWSER_CODES.has(code)) return 'other_browser';

  return code === 'access_denied' ? 'cancelled' : 'unknown';
};
