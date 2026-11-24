import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../../src/config/env.js';

export const ALL_PRODUCT_PERMISSIONS = [
  'products.read',
  'products.create',
  'products.update',
  'products.archive',
  'products.restore',
  'products.price.read',
  'products.price.update',
  'products.cost.read',
  'products.cost.update',
  'products.categories.read',
  'products.categories.manage',
  'products.units.read',
  'products.units.manage',
  'products.tax.read',
  'products.tax.manage',
  'products.duplicates.check',
  'products.activity.read',
  'products.export'
];

export const VIEWER_PRODUCT_PERMISSIONS = [
  'products.read',
  'products.price.read',
  'products.categories.read',
  'products.units.read',
  'products.tax.read'
];

export function createTestToken(user = {}, permissions = ALL_PRODUCT_PERMISSIONS) {
  const payload = {
    sub: user.id || randomUUID(),
    email: user.email || 'user@vyapaar.example.com',
    role: user.role || 'admin',
    ...(user.organizationId ? { organizationId: user.organizationId } : {}),
    ...(Array.isArray(permissions) ? { permissions } : {})
  };

  return jwt.sign(payload, config.jwt.secret, {
    algorithm: 'HS256',
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
    expiresIn: '1h'
  });
}
