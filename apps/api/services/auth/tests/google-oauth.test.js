import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { sequelize, User } from '../src/models/index.js';
import { setGoogleTokenVerifierForTest } from '../src/services/googleOAuth.service.js';
import { UnauthorizedError } from '@vyapaar/shared';

const app = createApp();

describe('Google OAuth / OIDC Authentication', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    await User.destroy({ where: {} });
    setGoogleTokenVerifierForTest(null);
  });

  afterAll(async () => {
    setGoogleTokenVerifierForTest(null);
    await sequelize.close();
  });

  it('GET /api/v1/auth/google/config returns configuration status without exposing client secret', async () => {
    const res = await request(app).get('/api/v1/auth/google/config');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('enabled');
    expect(res.body.data).not.toHaveProperty('clientSecret');
  });

  it('POST /api/v1/auth/google creates user, issues Vyapaar JWT session, and links safely on repeat login', async () => {
    setGoogleTokenVerifierForTest(async () => ({
      sub: 'google-sub-12345',
      email: 'ananya.rao@karnatakatech.in',
      firstName: 'Ananya',
      lastName: 'Rao',
      emailVerified: true
    }));

    const first = await request(app).post('/api/v1/auth/google').send({ idToken: 'valid.mock.google.token' });
    expect(first.status).toBe(200);
    expect(first.body.success).toBe(true);
    expect(first.body.data.accessToken).toBeTruthy();
    expect(first.body.data.refreshToken).toBeTruthy();
    expect(first.body.data.user.email).toBe('ananya.rao@karnatakatech.in');
    expect(first.body.data.user.oauth_provider).toBe('google');

    const second = await request(app).post('/api/v1/auth/google').send({ idToken: 'valid.mock.google.token' });
    expect(second.status).toBe(200);
    expect(second.body.data.user.id).toBe(first.body.data.user.id);
  });

  it('POST /api/v1/auth/google rejects invalid or unverified Google tokens', async () => {
    setGoogleTokenVerifierForTest(async () => {
      throw new UnauthorizedError('Google account email must be verified');
    });

    const res = await request(app).post('/api/v1/auth/google').send({ idToken: 'invalid.google.token' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
