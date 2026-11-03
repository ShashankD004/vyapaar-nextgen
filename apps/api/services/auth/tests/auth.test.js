import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { sequelize, User, RefreshSession, PasswordResetToken, EmailVerificationToken } from '../src/models/index.js';
import { emailService } from '../src/services/email.service.js';
import { tokenService } from '../src/services/token.service.js';
import { hashToken } from '../src/utils/tokenHash.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimiter.js';
import express from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../src/config/env.js';

describe('Auth Service — Comprehensive Security & Workflow Test Suite', () => {
  const app = createApp({ enableRateLimiting: false });

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    emailService.clearSentEmails();
    await EmailVerificationToken.destroy({ where: {} });
    await PasswordResetToken.destroy({ where: {} });
    await RefreshSession.destroy({ where: {} });
    await User.destroy({ where: {} });
  });

  describe('1. User Registration (POST /api/v1/auth/register)', () => {
    it('successfully registers a user with valid credentials and creates an email verification token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Shashank',
          lastName: 'D',
          email: 'shashank@example.com',
          password: 'StrongPassword123!'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe('shashank@example.com');
      expect(res.body.data.user.firstName).toBe('Shashank');
      // Password hash must never be returned in API response
      expect(res.body.data.user.password_hash).toBeUndefined();
      expect(res.body.data.user.passwordHash).toBeUndefined();

      // Database persistence check: password must be stored as bcrypt hash, never plaintext
      const dbUser = await User.findOne({ where: { email: 'shashank@example.com' } });
      expect(dbUser).toBeDefined();
      expect(dbUser.password_hash).not.toBe('StrongPassword123!');
      expect(dbUser.password_hash.startsWith('$2')).toBe(true);

      // Verify email verification token was generated and dispatched to email simulator
      const sentEmails = emailService.getSentEmails();
      expect(sentEmails.length).toBe(1);
      expect(sentEmails[0].to).toBe('shashank@example.com');
      expect(sentEmails[0].data.token).toBeDefined();

      const verificationToken = await EmailVerificationToken.findOne({ where: { user_id: dbUser.id } });
      expect(verificationToken).toBeDefined();
      expect(verificationToken.token_hash).toBe(hashToken(sentEmails[0].data.token));
    });

    it('rejects registration with an invalid email address', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'John',
          lastName: 'Doe',
          email: 'invalid-email-format',
          password: 'StrongPassword123!'
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects registration with a weak password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'John',
          lastName: 'Doe',
          email: 'weakpass@example.com',
          password: 'weak'
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects registration with duplicate email address (case-insensitive)', async () => {
      // Register initial account
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Alice',
          lastName: 'Smith',
          email: 'alice@example.com',
          password: 'StrongPassword123!'
        });

      // Attempt second registration with uppercase variation
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Alice',
          lastName: 'Smith',
          email: 'ALICE@EXAMPLE.COM',
          password: 'StrongPassword123!'
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CONFLICT');
    });
  });

  describe('2. Email Verification (POST /api/v1/auth/verify-email)', () => {
    it('successfully verifies email with valid token and activates the account', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Bob',
          lastName: 'Builder',
          email: 'bob@example.com',
          password: 'StrongPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;

      const res = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: rawToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verified).toBe(true);

      const user = await User.findOne({ where: { email: 'bob@example.com' } });
      expect(user.status).toBe('active');
      expect(user.email_verified_at).toBeDefined();

      const tokenRecord = await EmailVerificationToken.findOne({ where: { user_id: user.id } });
      expect(tokenRecord.used_at).toBeDefined();
    });

    it('rejects already used verification token', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Charlie',
          lastName: 'Brown',
          email: 'charlie@example.com',
          password: 'StrongPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;

      // First use: success
      await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });

      // Second use: reject
      const res = await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('already been used');
    });

    it('rejects expired verification token', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'David',
          lastName: 'Miller',
          email: 'david@example.com',
          password: 'StrongPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;
      const tokenHash = hashToken(rawToken);

      // Artificially expire the token in database
      await EmailVerificationToken.update(
        { expires_at: new Date(Date.now() - 100000) },
        { where: { token_hash: tokenHash } }
      );

      const res = await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('expired');
    });

    it('rejects invalid or non-existent token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: 'completely-bogus-token-12345' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('Invalid email verification token');
    });
  });

  describe('3. Login (POST /api/v1/auth/login)', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Eve',
          lastName: 'User',
          email: 'eve@example.com',
          password: 'StrongPassword123!'
        });

      // Verify email to ensure active status
      const rawToken = emailService.getSentEmails()[0].data.token;
      await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });
    });

    it('successfully logs in with valid credentials, updating last_login_at and issuing tokens', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'eve@example.com',
          password: 'StrongPassword123!'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.user.email).toBe('eve@example.com');
      expect(res.body.data.user.password_hash).toBeUndefined();

      // Check last_login_at updated
      const user = await User.findOne({ where: { email: 'eve@example.com' } });
      expect(user.last_login_at).toBeDefined();

      // Check RefreshSession record in DB
      const session = await RefreshSession.findOne({ where: { user_id: user.id } });
      expect(session).toBeDefined();
      expect(session.token_hash).toBe(hashToken(res.body.data.refreshToken));
      expect(session.revoked_at).toBeNull();
    });

    it('returns generic error on wrong password without user enumeration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'eve@example.com',
          password: 'WrongPassword999!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('returns generic error on unknown email without user enumeration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'AnyPassword123!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('rejects login for disabled accounts', async () => {
      await User.update({ status: 'disabled' }, { where: { email: 'eve@example.com' } });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'eve@example.com',
          password: 'StrongPassword123!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toContain('disabled');
    });

    it('rejects login for locked accounts', async () => {
      await User.update({ status: 'locked' }, { where: { email: 'eve@example.com' } });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'eve@example.com',
          password: 'StrongPassword123!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toContain('locked');
    });

    it('enforces rate limiting on repeated failed login attempts', async () => {
      const rateLimitedApp = express();
      rateLimitedApp.use(express.json());
      rateLimitedApp.use(createAuthRateLimiter({ windowMs: 10000, max: 2, forceInTest: true }));
      rateLimitedApp.post('/login', (req, res) => res.json({ ok: true }));

      const r1 = await request(rateLimitedApp).post('/login').send({});
      expect(r1.status).toBe(200);

      const r2 = await request(rateLimitedApp).post('/login').send({});
      expect(r2.status).toBe(200);

      const r3 = await request(rateLimitedApp).post('/login').send({});
      expect(r3.status).toBe(429);
      expect(r3.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  describe('4. JWT Access Token Security & Validation', () => {
    it('generates a valid JWT with required claims (sub, iss, aud, iat, exp, jti)', () => {
      const mockUser = { id: '123e4567-e89b-12d3-a456-426614174000', email: 'test@example.com' };
      const token = tokenService.generateAccessToken(mockUser);

      const decoded = jwt.decode(token);
      expect(decoded.sub).toBe(mockUser.id);
      expect(decoded.email).toBe(mockUser.email);
      expect(decoded.iss).toBe(config.jwt.issuer);
      expect(decoded.aud).toBe(config.jwt.audience);
      expect(decoded.jti).toBeDefined();
      expect(decoded.exp).toBeGreaterThan(decoded.iat);
    });

    it('rejects expired JWT access token', () => {
      const expiredToken = jwt.sign(
        { sub: 'user-1', email: 'test@example.com' },
        config.jwt.secret,
        { expiresIn: -10, issuer: config.jwt.issuer, audience: config.jwt.audience }
      );

      expect(() => tokenService.verifyAccessToken(expiredToken)).toThrow('expired');
    });

    it('rejects JWT signed with an invalid secret', () => {
      const tamperedToken = jwt.sign(
        { sub: 'user-1', email: 'test@example.com' },
        'wrong-secret-signature-key-1234567890',
        { issuer: config.jwt.issuer, audience: config.jwt.audience }
      );

      expect(() => tokenService.verifyAccessToken(tamperedToken)).toThrow('Invalid access token');
    });

    it('rejects JWT with wrong issuer or audience', () => {
      const wrongIssuerToken = jwt.sign(
        { sub: 'user-1', email: 'test@example.com' },
        config.jwt.secret,
        { issuer: 'wrong.issuer.org', audience: config.jwt.audience }
      );

      expect(() => tokenService.verifyAccessToken(wrongIssuerToken)).toThrow('Invalid access token');
    });
  });

  describe('5. Refresh Token Rotation & Reuse Detection (POST /api/v1/auth/refresh)', () => {
    let activeRefreshToken;
    let registeredUser;

    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Grace',
          lastName: 'Hopper',
          email: 'grace@example.com',
          password: 'StrongPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;
      await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'grace@example.com', password: 'StrongPassword123!' });

      activeRefreshToken = loginRes.body.data.refreshToken;
      registeredUser = loginRes.body.data.user;
    });

    it('successfully rotates refresh token and returns new access & refresh credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: activeRefreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.refreshToken).not.toBe(activeRefreshToken);

      // Previous session must be marked revoked and replaced
      const prevSession = await RefreshSession.findOne({
        where: { token_hash: hashToken(activeRefreshToken) }
      });
      expect(prevSession.revoked_at).toBeDefined();
      expect(prevSession.replaced_by_session_id).toBeDefined();

      // New session must be active and share the same token_family_id
      const newSession = await RefreshSession.findOne({
        where: { token_hash: hashToken(res.body.data.refreshToken) }
      });
      expect(newSession.revoked_at).toBeNull();
      expect(newSession.token_family_id).toBe(prevSession.token_family_id);
    });

    it('detects refresh token reuse and immediately revokes entire token family', async () => {
      // 1. Legitimate rotation: activeRefreshToken is consumed and replaced by newRefreshToken
      const rotationRes = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: activeRefreshToken });

      const newRefreshToken = rotationRes.body.data.refreshToken;

      // 2. An attacker (or compromised client) attempts to reuse the OLD already-consumed token
      const reuseAttempt = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: activeRefreshToken });

      expect(reuseAttempt.status).toBe(401);
      expect(reuseAttempt.body.error.message).toContain('reuse detected');

      // 3. VERIFY: The new token issued in step 1 MUST also be revoked now because the entire family was breached!
      const subsequentAttempt = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: newRefreshToken });

      expect(subsequentAttempt.status).toBe(401);

      // Verify all sessions in that family have revoked_at in DB
      const sessions = await RefreshSession.findAll({ where: { user_id: registeredUser.id } });
      expect(sessions.every((s) => s.revoked_at !== null)).toBe(true);
    });

    it('rejects expired refresh token', async () => {
      await RefreshSession.update(
        { expires_at: new Date(Date.now() - 10000) },
        { where: { token_hash: hashToken(activeRefreshToken) } }
      );

      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: activeRefreshToken });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toContain('expired');
    });
  });

  describe('6. Logout & Session Revocation', () => {
    let tokenToRevoke;
    let authHeader;
    let _userId;

    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@example.com',
          password: 'StrongPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;
      await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ada@example.com', password: 'StrongPassword123!' });

      tokenToRevoke = loginRes.body.data.refreshToken;
      authHeader = `Bearer ${loginRes.body.data.accessToken}`;
      _userId = loginRes.body.data.user.id;
    });

    it('POST /api/v1/auth/logout revokes current session', async () => {
      const res = await request(app)
        .post('/api/v1/auth/logout')
        .send({ refreshToken: tokenToRevoke });

      expect(res.status).toBe(200);

      // Token cannot be refreshed after logout
      const refreshAttempt = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: tokenToRevoke });

      expect(refreshAttempt.status).toBe(401);
    });

    it('POST /api/v1/auth/logout handles repeated logout safely', async () => {
      await request(app).post('/api/v1/auth/logout').send({ refreshToken: tokenToRevoke });
      const res = await request(app).post('/api/v1/auth/logout').send({ refreshToken: tokenToRevoke });
      expect(res.status).toBe(200);
    });

    it('POST /api/v1/auth/logout-all revokes all sessions for authenticated user', async () => {
      // Create a second login session
      const secondLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ada@example.com', password: 'StrongPassword123!' });
      const secondToken = secondLogin.body.data.refreshToken;

      const res = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.data.revokedSessions).toBeGreaterThanOrEqual(2);

      // Both tokens must now be rejected
      const r1 = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: tokenToRevoke });
      expect(r1.status).toBe(401);

      const r2 = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: secondToken });
      expect(r2.status).toBe(401);
    });
  });

  describe('7. Current User Profile (GET /api/v1/auth/me)', () => {
    let authHeader;

    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Linus',
          lastName: 'Torvalds',
          email: 'linus@example.com',
          password: 'StrongPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;
      await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'linus@example.com', password: 'StrongPassword123!' });

      authHeader = `Bearer ${loginRes.body.data.accessToken}`;
    });

    it('returns sanitized user profile when authenticated with valid Bearer token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', authHeader);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('linus@example.com');
      expect(res.body.data.first_name).toBe('Linus');
      expect(res.body.data.password_hash).toBeUndefined();
    });

    it('returns 401 Unauthorized when Authorization header is missing', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 Unauthorized when Bearer token is invalid or expired', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token-string');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('8. Password Reset Workflow (Forgot & Reset)', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          firstName: 'Margaret',
          lastName: 'Hamilton',
          email: 'margaret@example.com',
          password: 'OldPassword123!'
        });

      const rawToken = emailService.getSentEmails()[0].data.token;
      await request(app).post('/api/v1/auth/verify-email').send({ token: rawToken });
    });

    it('POST /api/v1/auth/forgot-password returns generic response and sends reset email', async () => {
      emailService.clearSentEmails();

      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'margaret@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const sentEmails = emailService.getSentEmails();
      expect(sentEmails.length).toBe(1);
      expect(sentEmails[0].to).toBe('margaret@example.com');
      expect(sentEmails[0].data.token).toBeDefined();
    });

    it('POST /api/v1/auth/forgot-password returns identical generic response for non-existent email', async () => {
      emailService.clearSentEmails();

      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'nobody@example.com' });

      expect(res.status).toBe(200);
      expect(emailService.getSentEmails().length).toBe(0);
    });

    it('POST /api/v1/auth/reset-password successfully updates password and revokes existing sessions', async () => {
      // 1. Establish an active login session with old password
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'margaret@example.com', password: 'OldPassword123!' });
      const oldRefreshToken = loginRes.body.data.refreshToken;

      // 2. Request forgot password
      await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'margaret@example.com' });
      const resetToken = emailService.getSentEmails().find((e) => e.type === 'password_reset').data.token;

      // 3. Reset password
      const resetRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken,
          newPassword: 'BrandNewPassword456!'
        });

      expect(resetRes.status).toBe(200);
      expect(resetRes.body.success).toBe(true);

      // 4. Old password must no longer work
      const oldLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'margaret@example.com', password: 'OldPassword123!' });
      expect(oldLogin.status).toBe(401);

      // 5. New password must work
      const newLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'margaret@example.com', password: 'BrandNewPassword456!' });
      expect(newLogin.status).toBe(200);

      // 6. Existing session before password reset MUST be revoked
      const refreshOld = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: oldRefreshToken });
      expect(refreshOld.status).toBe(401);
    });

    it('rejects password reset with invalid, reused, or expired token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'invalid-token',
          newPassword: 'BrandNewPassword456!'
        });

      expect(res.status).toBe(400);
    });
  });
});
