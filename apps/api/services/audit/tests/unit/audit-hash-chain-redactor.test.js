import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import crypto from 'node:crypto';
import { deepRedact } from '../../src/utils/redactor.js';
import { canonicalizeJson, calculateEventHash, verifyEventIntegrity, verifyEventChain } from '../../src/utils/hash-chain.js';
import { GENESIS_HASH } from '../../src/constants/audit.constants.js';
import { AuditService } from '../../src/services/audit.service.js';
import { IntegrityService } from '../../src/services/integrity.service.js';
import { runMigrations } from '../../src/config/migrate.js';
import { AuditEvent } from '../../src/models/index.js';

describe('Audit Microservice — Unit & Cryptographic Engine Tests (Module 13)', () => {
  beforeAll(async () => {
    await runMigrations();
  });

  describe('1. Server-Side Redaction Engine', () => {
    it('redacts passwords, tokens, secrets, and API keys deeply', () => {
      const input = {
        user: {
          name: 'Kavya Hegde',
          password: 'SuperSecretPassword123!',
          nested: {
            apiKey: 'ak_live_abcdef1234567890',
            jwtToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy',
            normalData: 'Karnataka Industrial Estate'
          }
        },
        authToken: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.secret',
        creditCard: '4532-1234-5678-9010',
        panNumber: 'ABCDE1234F'
      };

      const redacted = deepRedact(input);

      expect(redacted.user.password).toBe('[REDACTED]');
      expect(redacted.user.nested.apiKey).toBe('[REDACTED]');
      expect(redacted.user.nested.jwtToken).toBe('[REDACTED]');
      expect(redacted.user.nested.normalData).toBe('Karnataka Industrial Estate');
      expect(redacted.authToken).toBe('Bearer [REDACTED]');
      expect(redacted.creditCard).toBe('****-****-****-9010');
      expect(redacted.panNumber).toBe('ABCDE****F');
    });

    it('safely handles circular references and dates without throwing', () => {
      const circularObj = {
        name: 'Raghavendra Gowda',
        created: new Date('2026-11-01T00:00:00Z')
      };
      circularObj.self = circularObj;

      const result = deepRedact(circularObj);
      expect(result.name).toBe('Raghavendra Gowda');
      expect(result.created).toBeInstanceOf(Date);
      expect(result.self).toBe('[CIRCULAR]');
    });

    it('is a pure function that does not mutate the source object', () => {
      const original = {
        secretKey: 'my-confidential-secret',
        title: 'Demo Cauvery Components Settlement'
      };
      const copy = JSON.parse(JSON.stringify(original));

      deepRedact(original);
      expect(original).toEqual(copy);
    });
  });

  describe('2. Canonical JSON & SHA-256 Hash Chaining', () => {
    it('canonicalizeJson produces identical string regardless of key insertion order', () => {
      const objA = { z: 1, a: 'Cauvery', m: { b: 2, a: 1 } };
      const objB = { a: 'Cauvery', m: { a: 1, b: 2 }, z: 1 };

      expect(canonicalizeJson(objA)).toBe(canonicalizeJson(objB));
    });

    it('calculates deterministic SHA-256 hash for events', () => {
      const eventPayload = {
        organization_id: 'org-karnataka-001',
        sequence_number: 1,
        actor_id: 'usr-kavya-101',
        actor_type: 'user',
        action: 'invoice.issued',
        category: 'billing',
        resource_type: 'invoice',
        resource_id: 'inv-cauvery-5001',
        service_name: 'invoices-service',
        outcome: 'SUCCESS',
        occurred_at: '2026-11-15T10:00:00.000Z',
        correlation_id: 'trace-kavya-1',
        reason: 'Authorized invoice issuance',
        metadata: { amount: 45000, customer: 'Demo Sahyadri Engineering' },
        previous_integrity_hash: GENESIS_HASH
      };

      const hash1 = calculateEventHash(eventPayload);
      const hash2 = calculateEventHash(eventPayload);

      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64);
    });

    it('detects tampering when any payload field is modified', () => {
      const event = {
        organization_id: 'org-karnataka-001',
        sequence_number: 1,
        actor_id: 'usr-kavya-101',
        actor_type: 'user',
        action: 'invoice.issued',
        category: 'billing',
        resource_type: 'invoice',
        resource_id: 'inv-cauvery-5001',
        service_name: 'invoices-service',
        outcome: 'SUCCESS',
        occurred_at: '2026-11-15T10:00:00.000Z',
        correlation_id: 'trace-kavya-1',
        reason: 'Authorized invoice issuance',
        metadata: { amount: 45000 },
        previous_integrity_hash: GENESIS_HASH
      };

      event.integrity_hash = calculateEventHash(event);
      expect(verifyEventIntegrity(event)).toBe(true);

      // Tamper with outcome
      const tamperedEvent = { ...event, outcome: 'FAILURE' };
      expect(verifyEventIntegrity(tamperedEvent)).toBe(false);

      // Tamper with sequence number
      const tamperedSeq = { ...event, sequence_number: 2 };
      expect(verifyEventIntegrity(tamperedSeq)).toBe(false);
    });

    it('verifyEventChain detects broken chain link or missing intermediate event', () => {
      const ev1 = {
        id: crypto.randomUUID(),
        organization_id: 'org-karnataka-001',
        sequence_number: 1,
        actor_id: 'usr-kavya-101',
        actor_type: 'user',
        action: 'auth.login',
        category: 'security',
        resource_type: 'session',
        service_name: 'auth-service',
        outcome: 'SUCCESS',
        occurred_at: '2026-11-15T09:00:00.000Z',
        previous_integrity_hash: GENESIS_HASH
      };
      ev1.integrity_hash = calculateEventHash(ev1);

      const ev2 = {
        id: crypto.randomUUID(),
        organization_id: 'org-karnataka-001',
        sequence_number: 2,
        actor_id: 'usr-kavya-101',
        actor_type: 'user',
        action: 'invoice.create',
        category: 'billing',
        resource_type: 'invoice',
        service_name: 'invoices-service',
        outcome: 'SUCCESS',
        occurred_at: '2026-11-15T09:15:00.000Z',
        previous_integrity_hash: ev1.integrity_hash
      };
      ev2.integrity_hash = calculateEventHash(ev2);

      const chainResult = verifyEventChain([ev1, ev2], GENESIS_HASH);
      expect(chainResult.valid).toBe(true);
      expect(chainResult.count).toBe(2);

      // Break chain link
      const brokenEv2 = { ...ev2, previous_integrity_hash: '1111111111111111111111111111111111111111111111111111111111111111' };
      const brokenResult = verifyEventChain([ev1, brokenEv2], GENESIS_HASH);
      expect(brokenResult.valid).toBe(false);
      expect(brokenResult.error).toBe('BROKEN_CHAIN_LINK');
    });
  });

  describe('3. Append-Only Immutability Invariant', () => {
    it('throws error when trying to update or delete AuditEvent record directly', async () => {
      const orgId = crypto.randomUUID();
      const event = await AuditService.recordEvent({
        organization_id: orgId,
        actor_id: 'usr-raghavendra-201',
        actor_display_name: 'Raghavendra Gowda',
        action: 'payment.allocated',
        category: 'payments',
        resource_type: 'payment',
        resource_id: 'pay-sahana-101',
        service_name: 'payments-service',
        outcome: 'SUCCESS'
      });

      expect(event.sequence_number).toBe(1);
      expect(event.previous_integrity_hash).toBe(GENESIS_HASH);

      // Invariant check: update throws
      await expect(event.update({ outcome: 'FAILURE' })).rejects.toThrow(/IMMUTABILITY_VIOLATION/);

      // Invariant check: destroy throws
      await expect(event.destroy()).rejects.toThrow(/IMMUTABILITY_VIOLATION/);
    });
  });

  describe('4. AuditService Ingestion & Query Workflow', () => {
    it('chains consecutive events sequentially per tenant with increasing sequence numbers', async () => {
      const orgId = crypto.randomUUID();

      const e1 = await AuditService.recordEvent({
        organization_id: orgId,
        actor_id: 'usr-nandini-301',
        actor_display_name: 'Nandini Shetty',
        action: 'customer.created',
        category: 'customers',
        resource_type: 'customer',
        resource_id: 'cus-malnad-01',
        metadata: { customerName: 'Demo Malnad Agro Traders', passwordField: 'secretPass!' }
      });

      expect(e1.sequence_number).toBe(1);
      expect(e1.previous_integrity_hash).toBe(GENESIS_HASH);
      // Redaction check in persisted event
      expect(e1.metadata.passwordField).toBe('[REDACTED]');

      const e2 = await AuditService.recordEvent({
        organization_id: orgId,
        actor_id: 'usr-nandini-301',
        actor_display_name: 'Nandini Shetty',
        action: 'invoice.issued',
        category: 'billing',
        resource_type: 'invoice',
        resource_id: 'inv-malnad-101'
      });

      expect(e2.sequence_number).toBe(2);
      expect(e2.previous_integrity_hash).toBe(e1.integrity_hash);

      // Query verification
      const queryRes = await AuditService.queryEvents(orgId, { page: 1, limit: 10 });
      expect(queryRes.events.length).toBe(2);
      expect(queryRes.pagination.totalCount).toBe(2);

      // Detail verification
      const detailRes = await AuditService.getEventById(orgId, e2.id);
      expect(detailRes.integrity.verified).toBe(true);

      // Integrity verification
      const verifyRes = await IntegrityService.verifyTenantStream(orgId);
      expect(verifyRes.valid).toBe(true);
      expect(verifyRes.status).toBe('VALID');
      expect(verifyRes.event_count).toBe(2);
      expect(verifyRes.head_hash).toBe(e2.integrity_hash);

      // Dashboard metrics
      const dashboard = await AuditService.getDashboardSummary(orgId);
      expect(dashboard.totalEvents).toBe(2);
      expect(dashboard.outcomeBreakdown.SUCCESS).toBe(2);
      expect(dashboard.categoryBreakdown.customers).toBe(1);
      expect(dashboard.categoryBreakdown.billing).toBe(1);
    });
  });
});
