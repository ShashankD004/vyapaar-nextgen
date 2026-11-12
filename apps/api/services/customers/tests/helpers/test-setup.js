import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../../src/config/env.js';

export const ALL_CUSTOMER_PERMISSIONS = [
  'customers.read',
  'customers.create',
  'customers.update',
  'customers.archive'
];

export function createTestToken(
  user = {},
  permissions = ALL_CUSTOMER_PERMISSIONS
) {
  const payload = {
    sub: user.id || randomUUID(),
    email: user.email || 'user@vyapaar.example.com',
    role: user.role || 'user',
    ...(Array.isArray(permissions) ? { permissions } : {})
  };

  return jwt.sign(payload, config.jwt.secret, {
    algorithm: 'HS256',
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
    expiresIn: '1h'
  });
}
