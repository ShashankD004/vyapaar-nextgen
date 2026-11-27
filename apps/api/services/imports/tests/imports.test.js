import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { sequelize } from '../src/models/index.js';
import { setDomainImporterForTest } from '../src/services/import.service.js';

const app = createApp();
const ORG_1 = randomUUID();
const ORG_2 = randomUUID();
const USER_1 = randomUUID();
const token = jwt.sign({ sub: USER_1, roles: ['business_owner'], permissions: ['*'] }, env.jwtAccessSecret, { issuer: env.jwtIssuer, audience: env.jwtAudience });

describe('Phase 26 — Imports Service Tests', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
    setDomainImporterForTest(async () => ({ ok: true }));
  });

  it('previews CSV with column mapping, detects duplicates & invalid rows, executes import, and enforces tenant isolation', async () => {
    const csv = [
      'Company,EmailAddress',
      'Namma Industrial Supplies,billing@namma.example.com',
      'Namma Industrial Supplies,billing@namma.example.com',
      'Missing Email,'
    ].join('\n');

    const prevRes = await request(app)
      .post('/api/v1/imports/preview')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_1)
      .send({
        importType: 'customers',
        fileName: 'karnataka_customers.csv',
        mimeType: 'text/csv',
        csvContent: csv,
        columnMapping: { name: 'Company', email: 'EmailAddress' }
      });
    expect(prevRes.status).toBe(201);
    expect(prevRes.body.data.validRows).toBe(1);
    expect(prevRes.body.data.invalidRows).toBe(2);

    const execRes = await request(app)
      .post(`/api/v1/imports/${prevRes.body.data.id}/execute`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_1);
    expect(execRes.status).toBe(200);
    expect(execRes.body.data.importedRows).toBe(1);

    // Cross-tenant isolation
    const cross = await request(app)
      .post(`/api/v1/imports/${prevRes.body.data.id}/execute`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_2);
    expect(cross.status).toBe(404);
  });

  it('rejects unsupported file extensions and invalid MIME types', async () => {
    const bad = await request(app)
      .post('/api/v1/imports/preview')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_1)
      .send({ importType: 'customers', fileName: 'evil.exe', mimeType: 'application/octet-stream', csvContent: 'a,b\n1,2' });
    expect(bad.status).toBe(400);
  });
});
