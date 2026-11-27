import crypto from 'node:crypto';
import { ProcessedEvent } from '../models/index.js';
import { getRabbitChannel } from '../config/messaging.js';
import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';
import { TenantStatusService } from '../services/tenant-status.service.js';
import { AuditService } from '../services/audit.service.js';

function mapCategory(routingKey) {
  if (routingKey.startsWith('invoice.') || routingKey.startsWith('credit_note.')) return 'billing';
  if (routingKey.startsWith('payment.')) return 'payments';
  if (routingKey.startsWith('reconciliation.')) return 'reconciliation';
  if (routingKey.startsWith('collection.')) return 'collections';
  if (routingKey.startsWith('communication.')) return 'communications';
  if (routingKey.startsWith('intelligence.')) return 'intelligence';
  if (routingKey.startsWith('auth.') || routingKey.includes('suspended')) return 'security';
  if (routingKey.startsWith('customer.')) return 'customers';
  if (routingKey.startsWith('product.')) return 'products';
  if (routingKey.startsWith('export.')) return 'exports';
  if (routingKey.startsWith('report.')) return 'reporting';
  if (routingKey.startsWith('workflow.')) return 'workflow';
  if (routingKey.startsWith('file.')) return 'file_storage';
  if (routingKey.startsWith('subscription.')) return 'subscriptions';
  if (routingKey.startsWith('platform.')) return 'platform_admin';
  return 'general';
}

export async function handleDomainEvent(content, routingKey = 'system.event') {
  const eventId = content.id || crypto.randomUUID();

  // Check idempotency
  const alreadyProcessed = await ProcessedEvent.findOne({
    where: { event_id: String(eventId) }
  });
  if (alreadyProcessed) {
    return false;
  }

  const data = content.data || content.payload || {};
  const orgId = data.organizationId || data.organization_id || content.organizationId || content.organization_id;

  // Handle tenant suspension events
  if (routingKey === 'organization.suspended.v1' && orgId) {
    await TenantStatusService.setSuspended(orgId, true);
  } else if (routingKey === 'organization.reactivated.v1' && orgId) {
    await TenantStatusService.setSuspended(orgId, false);
  }

  if (orgId) {
    const actorId = content.actorId || data.actorId || data.userId || 'system';
    const actorType = content.actorType || data.actorType || (actorId === 'system' ? 'system' : 'user');
    const actorName = content.actorName || data.actorName || data.userName || null;

    await AuditService.recordEvent({
      organization_id: orgId,
      actor_id: String(actorId),
      actor_type: String(actorType),
      actor_display_name: actorName ? String(actorName) : null,
      action: routingKey,
      category: mapCategory(routingKey),
      resource_type: data.resourceType || routingKey.split('.')[0] || 'entity',
      resource_id: data.id || data.resourceId || data.invoiceId || data.paymentId || null,
      service_name: content.source || `${routingKey.split('.')[0]}-service`,
      outcome: 'SUCCESS',
      occurred_at: content.time ? new Date(content.time) : new Date(),
      correlation_id: content.correlationId || data.correlationId || null,
      metadata: data,
      source_event_id: eventId
    });
  }

  await ProcessedEvent.create({
    id: crypto.randomUUID(),
    event_id: String(eventId),
    handler_name: 'audit-consumer',
    processed_at: new Date()
  });

  return true;
}

export async function startAuditConsumer() {
  const channel = await getRabbitChannel();
  if (!channel) {
    logger.warn('[Audit Consumer] Skipping consumer setup (RabbitMQ not connected).');
    return null;
  }

  const queue = config.rabbitmq.queue;
  await channel.assertQueue(queue, {
    durable: true
  });

  const routingKeys = [
    'invoice.#',
    'credit_note.#',
    'export.#',
    'report.#',
    'workflow.#',
    'file.#',
    'subscription.#',
    'platform.#',
    'payment.#',
    'customer.#',
    'product.#',
    'reconciliation.#',
    'collection.#',
    'communication.#',
    'intelligence.#',
    'organization.#',
    'auth.#'
  ];

  for (const rk of routingKeys) {
    await channel.bindQueue(queue, config.rabbitmq.exchange, rk);
  }

  await channel.consume(queue, async (msg) => {
    if (!msg) return;

    try {
      const content = JSON.parse(msg.content.toString());
      const routingKey = msg.fields.routingKey;
      await handleDomainEvent(content, routingKey);
      channel.ack(msg);
    } catch (err) {
      logger.error(`[Audit Consumer] Error processing event: ${err.message}`);
      channel.ack(msg); // acknowledge to prevent infinite poison loop in non-DLX
    }
  });

  logger.info('[Audit Consumer] Audit consumer subscribed to topic exchange.');
  return channel;
}
