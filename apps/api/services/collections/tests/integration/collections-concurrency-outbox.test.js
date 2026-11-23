import { describe, it, expect, beforeAll } from 'vitest';
import { runMigrations } from '../../src/config/migrate.js';
import { SequenceRepository } from '../../src/repositories/sequence.repository.js';
import { OutboxEvent } from '../../src/models/OutboxEvent.js';
import { CollectionsConsumer } from '../../src/consumers/collections.consumer.js';
import { CollectionCase } from '../../src/models/CollectionCase.js';
import { upstreamClient } from '../../src/services/upstream-client.service.js';

describe('Collections Microservice — Concurrency, Outbox & Event Idempotency Tests', () => {
  const orgId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const customerId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const invoiceId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  beforeAll(async () => {
    await runMigrations();
  });

  it('CONC-1: Generates gap-free sequential case references under parallel generation', async () => {
    const results = await Promise.all([
      SequenceRepository.getNextReference(orgId, 'case'),
      SequenceRepository.getNextReference(orgId, 'case'),
      SequenceRepository.getNextReference(orgId, 'case'),
      SequenceRepository.getNextReference(orgId, 'case')
    ]);

    const numbers = results.map((r) => parseInt(r.split('-')[2], 10));
    numbers.sort((a, b) => a - b);

    expect(numbers[0]).toBe(1);
    expect(numbers[1]).toBe(2);
    expect(numbers[2]).toBe(3);
    expect(numbers[3]).toBe(4);
  });

  it('OUTBOX-1: Transactional Outbox pattern stores CloudEvents v1.0 standard events', async () => {
    await OutboxEvent.create({
      topic: 'vyapaar.events.topic',
      routing_key: 'collection.case_created.v1',
      payload: {
        specversion: '1.0',
        type: 'vyapaar.collection.case_created',
        source: '/services/collections-service',
        id: '12345678-1234-4234-8234-123456789abc',
        data: { organizationId: orgId, caseReference: 'CAS-202611-00001' }
      },
      status: 'pending'
    });

    const pending = await OutboxEvent.findAll({ where: { status: 'pending' } });
    expect(pending.length).toBeGreaterThanOrEqual(1);
    const item = pending[0];
    expect(item.payload.specversion).toBe('1.0');
    expect(item.payload.type).toContain('vyapaar.collection');
  });

  it('IDEMP-1: Inbound consumer guarantees idempotent processing and resolves settled cases', async () => {
    // Seed an active case
    const c = await CollectionCase.create({
      organization_id: orgId,
      customer_id: customerId,
      invoice_id: invoiceId,
      case_reference: 'CAS-TEST-0001',
      case_type: 'invoice_level',
      case_status: 'open',
      priority: 'high',
      priority_score: 70,
      outstanding_amount_snapshot: '50000.00',
      currency: 'INR'
    });

    // Mock upstream invoice now paid
    upstreamClient.setMockInvoice(invoiceId, {
      id: invoiceId,
      organization_id: orgId,
      status: 'paid',
      balance_due: '0.00'
    });

    const event = {
      id: 'event-unique-id-999',
      type: 'vyapaar.payment.allocated',
      data: {
        organizationId: orgId,
        invoiceId,
        allocatedAmount: '50000.00'
      }
    };

    // First processing
    const res1 = await CollectionsConsumer.handleInboundEvent(event);
    expect(res1.success).toBe(true);

    await c.reload();
    expect(c.case_status).toBe('resolved');

    // Duplicate processing: skipped idempotently
    const res2 = await CollectionsConsumer.handleInboundEvent(event);
    expect(res2.skipped).toBe(true);
    expect(res2.reason).toBe('already_processed');
  });
});
