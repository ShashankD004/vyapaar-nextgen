import { createLogger } from '@vyapaar/shared';
import { ProcessedEvent } from '../models/index.js';
import { EXCHANGE_NAME, getChannel } from '../config/messaging.js';
import { startWorkflowInstance } from '../engine/workflow-engine.service.js';

const logger = createLogger('workflow-consumer');

export async function handleInboundEvent(envelope) {
  const eventId = envelope?.id;
  const eventType = envelope?.type;
  const data = envelope?.data || {};
  const organizationId = data.organizationId;

  if (!eventId || !eventType || !organizationId) {
    return { processed: false, reason: 'missing_fields' };
  }

  const already = await ProcessedEvent.findByPk(eventId);
  if (already) {
    return { processed: false, duplicate: true };
  }

  if (eventType === 'credit_note.submitted.v1') {
    await startWorkflowInstance(
      organizationId,
      {
        definitionCode: 'credit_note_approval',
        entityType: 'credit_note',
        entityId: data.creditNoteId || data.id || eventId,
        triggerEvent: eventType,
        contextPayload: data
      },
      data.submittedBy || null,
      null
    );
  } else if (eventType === 'invoice.high_value_pending.v1') {
    await startWorkflowInstance(
      organizationId,
      {
        definitionCode: 'invoice_high_value_approval',
        entityType: 'invoice',
        entityId: data.invoiceId || data.id || eventId,
        triggerEvent: eventType,
        contextPayload: data
      },
      data.createdBy || null,
      null
    );
  }

  await ProcessedEvent.create({ eventId, eventType });
  return { processed: true, duplicate: false };
}

export async function startWorkflowConsumer() {
  const channel = getChannel();
  if (!channel) return;

  const queue = 'workflow.service.events';
  await channel.assertQueue(queue, { durable: true });
  await channel.bindQueue(queue, EXCHANGE_NAME, 'credit_note.submitted.v1');
  await channel.bindQueue(queue, EXCHANGE_NAME, 'invoice.high_value_pending.v1');

  channel.consume(queue, async (msg) => {
    if (!msg) return;
    try {
      const envelope = JSON.parse(msg.content.toString());
      await handleInboundEvent(envelope);
      channel.ack(msg);
    } catch (err) {
      logger.error({ err: err.message }, 'Workflow consumer failed to process message');
      channel.nack(msg, false, false);
    }
  });
}
