// k6/journeys/auth-callback.js
// HTTP journey: simulate the auth callback flow without OAuth redirect
// Thresholds: auth < 1s, API < 1s, error < 1%
//
// This journey tests the SERVER-SIDE portion of authentication:
//   1. Verify session via getUser (callback's key check)
//   2. Check that the terms are accepted (app_metadata.terms_version)
//
// This does NOT test Google OAuth itself (external to the app).
// What it tests: Supabase Auth API under load, session validation,
// and terms metadata — the critical auth path.
// Login is done once in setup() — all VUs reuse the same session.

import http from 'k6/http';
import { check } from 'k6';
import {
  validateEnv,
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY,
  THRESHOLDS,
  STAGES_LIGHT,
} from '../shared/config.js';
import { login } from '../shared/auth.js';

export const options = {
  stages: STAGES_LIGHT,
  thresholds: THRESHOLDS.httpAuth,
};

export function setup() {
  validateEnv();
  // Login once in setup — all VUs reuse the same session.
  // The auth endpoint is tested separately by login.js.
  const session = login('loadtest-0@reviuy.qa');
  if (!session) {
    throw new Error('[auth-callback] Setup login failed');
  }
  console.log(`[auth-callback] Testing auth flow against ${SUPABASE_URL}, logged in as loadtest-0`);
  return { supabaseUrl: SUPABASE_URL, accessToken: session.access_token };
}

export default function (data) {
  const { supabaseUrl, accessToken } = data;

  // ---- Step 1: getUser (callback verifies the session) ----
  const userRes = http.get(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
    tags: { type: 'api' },
  });

  if (
    !check(userRes, {
      'getUser returns 200': (r) => r.status === 200,
      'user.id exists': (r) => JSON.parse(r.body).id !== undefined,
    })
  ) {
    console.error(`[auth-callback] getUser failed: ${userRes.status}`);
    return;
  }

  const userData = JSON.parse(userRes.body);

  // ---- Step 2: Check terms (callback's branching logic) ----
  // Los términos los firma solo el servidor en app_metadata; el seed ya los deja aceptados.
  check(userData, {
    'terms accepted in app_metadata': (u) => Boolean(u?.app_metadata?.terms_version),
  });
}

export function teardown() {
  // Cleanup handled by workflow-level cleanup job after all journeys complete.
}
