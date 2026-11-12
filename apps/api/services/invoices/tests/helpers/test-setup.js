import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../../src/config/env.js';

export const ALL_INVOICE_PERMISSIONS = [
  'invoices.read',
  'invoices.create',
  'invoices.update',
  'invoices.update_draft',
  'invoices.issue',
  'invoices.void',
  'invoices.delete_draft',
  'invoices.export',
  'invoices.manage_numbering'
];

export const VIEWER_INVOICE_PERMISSIONS = ['invoices.read'];

export function createTestToken(user = {}, permissions = ALL_INVOICE_PERMISSIONS) {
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
