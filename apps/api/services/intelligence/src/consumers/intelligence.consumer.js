import { ProcessedEvent } from '../models/index.js';
import { getRabbitChannel } from '../config/messaging.js';
import { config } from '../config/env.js';
import { logger } from '@vyapaar/shared';
import { TenantStatusService } from '../services/tenant-status.service.js';
import { RiskService } from '../services/risk.service.js';
import { UpstreamClientService } from '../services/upstream-client.service.js';

export async function startIntelligenceConsumer() {
  const channel = await getRabbitChannel();
  if (!channel) {
    logger.warn('[AMQP Consumer] Skipping consumer setup (RabbitMQ not connected).');
    return null;
  }

  const queue = config.rabbitmq.queue;
  await channel.assertQueue(queue, {
    durable: true,
    deadLetterExchange: 'vyapaar.events.dlx',
    deadLetterRoutingKey: 'dlx.intelligence'
  });

  const routingKeys = [
    'invoice.issued.v1',
    'payment.allocated.v1',
    'organization.suspended.v1',
    'organization.reactivated.v1'
  ];

  for (const rk of routingKeys) {
    await channel.bindQueue(queue, config.rabbitmq.exchange, rk);
  }

  await channel.consume(queue, async (msg) => {
    if (!msg) return;

    try {
      const content = JSON.parse(msg.content.toString());
      const eventId = content.id || msg.properties.messageId;
      const routingKey = msg.fields.routingKey;

      if (eventId) {
        const alreadyProcessed = await ProcessedEvent.findByPk(eventId);
        if (alreadyProcessed) {
          channel.ack(msg);
          return;
        }
      }

      const data = content.data || {};
      const orgId = data.organizationId || data.organization_id;

      if (routingKey === 'organization.suspended.v1' && orgId) {
        await TenantStatusService.setSuspended(orgId, true);
      } else if (routingKey === 'organization.reactivated.v1' && orgId) {
        await TenantStatusService.setSuspended(orgId, false);
      } else if (routingKey === 'invoice.issued.v1' && orgId && (data.invoiceId || data.id)) {
        const invoiceId = data.invoiceId || data.id;
        // Seed invoice into mock/upstream cache and assess
        UpstreamClientService.seedMockInvoice(orgId, {
          id: invoiceId,
          customer_id: data.customerId || data.customer_id,
          invoice_number: data.invoiceNumber || data.invoice_number || 'INV-2026-AUTO',
          balance_due: data.totalAmount || data.total_amount || 50000,
          due_date: data.dueDate || new Date(Date.now() - 5 * 86400000).toISOString(),
          currency: data.currency || 'INR'
        });
        await RiskService.assessInvoiceRisk(orgId, invoiceId);
      }

      if (eventId) {
        await ProcessedEvent.create({
          event_id: eventId,
          consumer_name: 'intelligence-service',
          processed_at: new Date()
        });
      }

      channel.ack(msg);
    } catch (err) {
      logger.error(`[AMQP Consumer] Failed to process message: ${err.message}`);
      channel.nack(msg, false, false); // Send to DLX
    }
  });

  logger.info('[AMQP Consumer] Intelligence event consumer active.');
  return channel;
}
