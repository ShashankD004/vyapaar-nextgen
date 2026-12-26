import { BadRequestError, UnauthorizedError } from '@vyapaar/shared';
import { config } from '../config/env.js';

const VALID_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
let customVerifier = null;

export function setGoogleTokenVerifierForTest(fn) {
  customVerifier = fn;
}

/**
 * Verifies a Google OIDC ID token and validates issuer, audience, expiry, and verified email.
 * @param {string} idToken
 * @returns {Promise<{ sub: string, email: string, firstName: string, lastName: string, emailVerified: boolean }>}
 */
export async function verifyGoogleIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new UnauthorizedError('Google ID token is required');
  }

  if (customVerifier) {
    return customVerifier(idToken);
  }

  if (!config.google.clientId) {
    throw new BadRequestError('Google Sign-In is not configured. Set GOOGLE_CLIENT_ID in environment.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  let payload;
  try {
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (!resp.ok) {
      throw new UnauthorizedError('Invalid Google identity token');
    }
    payload = await resp.json();
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof UnauthorizedError || err instanceof BadRequestError) {
      throw err;
    }
    throw new UnauthorizedError('Failed to verify Google identity token');
  }

  if (!payload || !VALID_ISSUERS.has(payload.iss)) {
    throw new UnauthorizedError('Invalid Google token issuer');
  }
  if (payload.aud !== config.google.clientId) {
    throw new UnauthorizedError('Google token audience mismatch');
  }
  const expMs = Number(payload.exp || 0) * 1000;
  if (!Number.isFinite(expMs) || expMs <= Date.now()) {
    throw new UnauthorizedError('Google identity token has expired');
  }
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
  if (!emailVerified || !payload.email || !payload.sub) {
    throw new UnauthorizedError('Google account email must be verified');
  }

  return {
    sub: String(payload.sub),
    email: String(payload.email).trim().toLowerCase(),
    firstName: String(payload.given_name || payload.name?.split(' ')[0] || 'Google').slice(0, 100),
    lastName: String(payload.family_name || payload.name?.split(' ').slice(1).join(' ') || 'User').slice(0, 100),
    emailVerified: true
  };
}
