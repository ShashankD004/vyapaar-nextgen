import { createEventEnvelope } from '@vyapaar/shared';

export const AUTH_EVENT_TYPES = Object.freeze({
  USER_REGISTERED: 'org.vyapaar.auth.user.registered',
  EMAIL_VERIFIED: 'org.vyapaar.auth.email.verified',
  PASSWORD_RESET: 'org.vyapaar.auth.password.reset',
  SESSION_REVOKED: 'org.vyapaar.auth.session.revoked'
});

/**
 * Creates an event envelope for user registration.
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.email
 * @param {string} params.firstName
 * @param {string} params.lastName
 * @param {string} [params.correlationId]
 * @returns {import('@vyapaar/shared').EventEnvelope}
 */
export function createUserRegisteredEvent({ userId, email, firstName, lastName, correlationId }) {
  return createEventEnvelope({
    type: AUTH_EVENT_TYPES.USER_REGISTERED,
    source: '/services/auth-service',
    correlationId,
    metadata: { userId },
    data: {
      userId,
      email,
      firstName,
      lastName
    }
  });
}

/**
 * Creates an event envelope for email verification.
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.email
 * @param {string} [params.correlationId]
 * @returns {import('@vyapaar/shared').EventEnvelope}
 */
export function createEmailVerifiedEvent({ userId, email, correlationId }) {
  return createEventEnvelope({
    type: AUTH_EVENT_TYPES.EMAIL_VERIFIED,
    source: '/services/auth-service',
    correlationId,
    metadata: { userId },
    data: {
      userId,
      email
    }
  });
}

/**
 * Creates an event envelope for password reset completion.
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.email
 * @param {string} [params.correlationId]
 * @returns {import('@vyapaar/shared').EventEnvelope}
 */
export function createPasswordResetEvent({ userId, email, correlationId }) {
  return createEventEnvelope({
    type: AUTH_EVENT_TYPES.PASSWORD_RESET,
    source: '/services/auth-service',
    correlationId,
    metadata: { userId },
    data: {
      userId,
      email
    }
  });
}

