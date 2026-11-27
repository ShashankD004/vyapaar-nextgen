import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { sequelize, FileRecord, OutboxEvent } from '../src/models/index.js';
import { LocalStorageAdapter } from '../src/storage-adapters/local-storage.adapter.js';
import { setStorageAdapterForTest } from '../src/storage-adapters/storage-factory.js';
import { setMalwareScannerForTest } from '../src/security/malware-scanner.js';
import { setQuotaProviderForTest } from '../src/services/quota.service.js';

const app = createApp();
const ORG_KA_1 = randomUUID();
const ORG_KA_2 = randomUUID();
const USER_KAVYA = randomUUID();
const USER_RAGHAV = randomUUID();

let tempDir;

function signToken(userId, roles = ['finance_manager'], permissions = ['*']) {
  return jwt.sign({ sub: userId, roles, permissions }, env.jwtAccessSecret, {
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    expiresIn: '1h'
  });
}

describe('Module 21 — File Storage Microservice Security, Validation & Lifecycle Tests', () => {
  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vyapaar-fs-test-'));
    setStorageAdapterForTest(new LocalStorageAdapter(tempDir));
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    setMalwareScannerForTest(null);
    setQuotaProviderForTest(async () => ({ quotaBytes: 5 * 1024 * 1024, unlimited: false }));
  });

  it('FS1: uploads valid PDF, verifies SHA-256 integrity, and serves secure download headers', async () => {
    const token = signToken(USER_KAVYA);
    const pdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');

    const uploadRes = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        fileName: 'Cauvery_Components_PO.pdf',
        mimeType: 'application/pdf',
        contentBase64: pdfBuffer.toString('base64'),
        ownerService: 'customers',
        ownerResourceType: 'customer',
        ownerResourceId: 'cust-cauvery-01'
      });

    expect(uploadRes.status).toBe(201);
    const file = uploadRes.body.data;
    expect(file.status).toBe('AVAILABLE');
    expect(file.scanStatus).toBe('scan_unavailable');
    expect(file.checksum).toHaveLength(64);
    expect(file.storageKey).not.toContain('Cauvery_Components_PO');

    // Integrity check
    const verifyRes = await request(app)
      .post(`/api/v1/files/${file.id}/verify-integrity`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.valid).toBe(true);

    // Secure download
    const dlRes = await request(app)
      .get(`/api/v1/files/${file.id}/download`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['x-content-type-options']).toBe('nosniff');
    expect(dlRes.body.equals(pdfBuffer)).toBe(true);
  });

  it('FS2: blocks unauthenticated access, path traversal, blocked executables, MIME spoofing, and quarantines infected files', async () => {
    const token = signToken(USER_KAVYA);

    // Unauthenticated
    const unauth = await request(app).get('/api/v1/files');
    expect(unauth.status).toBe(401);

    // Path traversal
    const traversal = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        fileName: '../../etc/passwd.txt',
        mimeType: 'text/plain',
        content: 'hello'
      });
    expect(traversal.status).toBe(400);
    expect(traversal.body.error.code).toBe('UNSAFE_FILE_NAME');

    // Executable extension blocked
    const exeRes = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        fileName: 'payload.exe',
        mimeType: 'application/octet-stream',
        contentBase64: Buffer.from('MZ...').toString('base64')
      });
    expect(exeRes.status).toBe(400);
    expect(exeRes.body.error.code).toBe('BLOCKED_FILE_TYPE');

    // Spoofed PDF (claims application/pdf, contains plain text instead of %PDF-)
    const spoofRes = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        fileName: 'fake.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('not really a pdf').toString('base64')
      });
    expect(spoofRes.status).toBe(400);
    expect(spoofRes.body.error.code).toBe('INVALID_FILE_SIGNATURE');

    // Malware quarantine blocks download
    setMalwareScannerForTest(async () => ({
      status: 'scan_quarantined',
      reason: 'EICAR test signature detected'
    }));
    const qRes = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        fileName: 'quarantined.txt',
        mimeType: 'text/plain',
        content: 'suspicious content'
      });
    expect(qRes.status).toBe(201);
    expect(qRes.body.data.status).toBe('QUARANTINED');

    const qDl = await request(app)
      .get(`/api/v1/files/${qRes.body.data.id}/download`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_1);
    expect(qDl.status).toBe(403);
  });

  it('FS3: enforces storage quotas, releases quota on deletion, protects legal-hold and immutable invoice PDFs', async () => {
    const token = signToken(USER_KAVYA);
    setQuotaProviderForTest(async () => ({ quotaBytes: 200, unlimited: false }));

    const smallTxt = Buffer.from('Namma Industrial Supplies ledger note (120 bytes)' + ' '.repeat(70));
    const okUpload = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ fileName: 'note1.txt', mimeType: 'text/plain', contentBase64: smallTxt.toString('base64') });
    expect(okUpload.status).toBe(201);

    // Second upload exceeds 200-byte org quota
    const overQuota = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ fileName: 'note2.txt', mimeType: 'text/plain', contentBase64: smallTxt.toString('base64') });
    expect(overQuota.status).toBe(413);
    expect(overQuota.body.error.code).toBe('STORAGE_QUOTA_EXCEEDED');

    // Delete first file -> releases quota -> second upload succeeds
    const delRes = await request(app)
      .delete(`/api/v1/files/${okUpload.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2);
    expect(delRes.status).toBe(200);

    const afterDelUpload = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({ fileName: 'note2.txt', mimeType: 'text/plain', contentBase64: smallTxt.toString('base64') });
    expect(afterDelUpload.status).toBe(201);

    // Legal hold + invoice immutability
    setQuotaProviderForTest(async () => ({ quotaBytes: 5 * 1024 * 1024, unlimited: false }));
    const invPdf = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({
        fileName: 'INV-2026-001.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('%PDF-1.4\n%%EOF').toString('base64'),
        ownerService: 'invoices',
        ownerResourceType: 'invoice',
        ownerResourceId: 'inv-1',
        legalHold: true
      });
    expect(invPdf.status).toBe(201);

    const verBlock = await request(app)
      .post(`/api/v1/files/${invPdf.body.data.id}/versions`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2)
      .send({
        fileName: 'INV-2026-001.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('%PDF-1.4\n%%EOF').toString('base64')
      });
    expect(verBlock.status).toBe(409);
    expect(verBlock.body.error.code).toBe('IMMUTABLE_FINANCIAL_DOCUMENT');

    const holdBlock = await request(app)
      .delete(`/api/v1/files/${invPdf.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .set('x-organization-id', ORG_KA_2);
    expect(holdBlock.status).toBe(409);
    expect(holdBlock.body.error.code).toBe('LEGAL_HOLD_ACTIVE');
  });

  it('FS4: enforces tenant isolation, expiring shares, and expired file download rejection', async () => {
    const tokenOrg1 = signToken(USER_KAVYA);
    const tokenOrg2 = signToken(USER_RAGHAV);

    const up = await request(app)
      .post('/api/v1/files/upload')
      .set('Authorization', `Bearer ${tokenOrg1}`)
      .set('x-organization-id', ORG_KA_1)
      .send({
        fileName: 'Sahyadri_Contract.txt',
        mimeType: 'text/plain',
        content: 'Confidential Karnataka contract terms'
      });
    expect(up.status).toBe(201);
    const fileId = up.body.data.id;

    // Cross-tenant download denied (404 scoped to org)
    const crossDl = await request(app)
      .get(`/api/v1/files/${fileId}/download`)
      .set('Authorization', `Bearer ${tokenOrg2}`)
      .set('x-organization-id', ORG_KA_2);
    expect(crossDl.status).toBe(404);

    // Create and revoke share
    const shareRes = await request(app)
      .post(`/api/v1/files/${fileId}/share`)
      .set('Authorization', `Bearer ${tokenOrg1}`)
      .set('x-organization-id', ORG_KA_1)
      .send({ expiresInHours: 12, maxDownloads: 3 });
    expect(shareRes.status).toBe(201);
    expect(shareRes.body.data.shareToken).toBeTruthy();

    const revokeRes = await request(app)
      .delete(`/api/v1/files/${fileId}/share/${shareRes.body.data.share.id}`)
      .set('Authorization', `Bearer ${tokenOrg1}`)
      .set('x-organization-id', ORG_KA_1);
    expect(revokeRes.status).toBe(200);

    // Expired file rejected
    await FileRecord.update({ expiresAt: new Date(Date.now() - 60000) }, { where: { id: fileId } });
    const expDl = await request(app)
      .get(`/api/v1/files/${fileId}/download`)
      .set('Authorization', `Bearer ${tokenOrg1}`)
      .set('x-organization-id', ORG_KA_1);
    expect(expDl.status).toBe(410);

    const outboxCount = await OutboxEvent.count({ where: { organizationId: ORG_KA_1 } });
    expect(outboxCount).toBeGreaterThan(0);
  });
});
