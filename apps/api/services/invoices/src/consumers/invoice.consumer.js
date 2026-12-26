import { logger, addDecimal, subDecimal, compareDecimal, formatMoney } from '@vyapaar/shared';
import { getRabbitMQChannel } from '../config/messaging.js';
import { sequelize } from '../config/database.js';
import { INVOICE_ACTIVITY_TYPES, INVOICE_STATUSES } from '../constants/invoice.constants.js';
import { Invoice, InvoiceActivity, InvoiceStatusHistory, ProcessedEvent } from '../models/index.js';
import { tenantStatusService } from '../services/tenant-status.service.js';

/**
 * Processes inbound organization and financial events idempotently via processed_events.
 */
export async function handleInboundEvent(eventPayload) {
  if (!eventPayload || !eventPayload.type) return;
  const { type, data, id: rawEventId, eventId } = eventPayload;
  const dedupeId = eventId || rawEventId;

  // Immediate tenant status guards
  switch (type) {
    case 'vyapaar.organization.suspended':
    case 'organization.suspended.v1': {
      await tenantStatusService.suspendOrganization(
        data?.id || data?.organization_id || data?.organizationId
      );
      return;
    }
    case 'vyapaar.organization.reactivated':
    case 'organization.reactivated.v1': {
      await tenantStatusService.reactivateOrganization(
        data?.id || data?.organization_id || data?.organizationId
      );
      return;
    }
    case 'vyapaar.membership.removed':
    case 'membership.removed.v1': {
      await tenantStatusService.setMemberStatus(
        data?.organization_id || data?.organizationId,
        data?.user_id || data?.userId,
        'removed'
      );
      return;
    }
    case 'vyapaar.membership.updated':
    case 'vyapaar.membership.suspended':
    case 'membership.updated.v1': {
      const status = data?.membership_status || data?.status;
      if (status) {
        await tenantStatusService.setMemberStatus(
          data?.organization_id || data?.organizationId,
          data?.user_id || data?.userId,
          status
        );
      }
      return;
    }
    default:
      break;
  }

  // Financial state sync events (Modules 8 Payments & 9 Credit Notes) require strict idempotency
  if (
    type === 'vyapaar.payment.allocated' ||
    type === 'payment.allocated.v1' ||
    type === 'vyapaar.payment.reversed' ||
    type === 'payment.reversed.v1' ||
    type === 'vyapaar.payment.allocation_reversed' ||
    type === 'payment.allocation_reversed.v1' ||
    type === 'vyapaar.credit_note.applied' ||
    type === 'credit_note.applied.v1'
  ) {
    const invoiceId = data?.invoice_id || data?.invoiceId;
    const organizationId = data?.organization_id || data?.organizationId;
    const delta = data?.allocated_amount || data?.amount;
    if (!invoiceId || !organizationId || delta === undefined) return;

    await sequelize.transaction(async (transaction) => {
      if (dedupeId) {
        const alreadyProcessed = await ProcessedEvent.findByPk(dedupeId, { transaction });
        if (alreadyProcessed) return;
      }

      const invoice = await Invoice.findOne({
        where: { id: invoiceId, organization_id: organizationId },
        transaction
      });
      if (!invoice || invoice.status === INVOICE_STATUSES.DRAFT || invoice.status === INVOICE_STATUSES.VOIDED) {
        return;
      }

      const prevStatus = invoice.status;
      let nextPaid = invoice.paid_amount;
      let nextCredited = invoice.credited_amount;

      if (type === 'vyapaar.payment.allocated' || type === 'payment.allocated.v1') {
        nextPaid = formatMoney(addDecimal(invoice.paid_amount, delta));
      } else if (type.includes('reversed')) {
        const subtracted = subDecimal(invoice.paid_amount, delta);
        nextPaid = compareDecimal(subtracted, '0') < 0 ? '0.00' : formatMoney(subtracted);
      } else if (type.includes('credit_note.applied')) {
        nextCredited = formatMoney(addDecimal(invoice.credited_amount, delta));
      }

      const settledTotal = addDecimal(nextPaid, nextCredited);
      const rawBalance = subDecimal(invoice.grand_total, settledTotal);
      const nextBalance = compareDecimal(rawBalance, '0') <= 0 ? '0.00' : formatMoney(rawBalance);

      let nextStatus = invoice.status;
      if (compareDecimal(nextBalance, '0') === 0) {
        nextStatus = INVOICE_STATUSES.PAID;
      } else if (compareDecimal(settledTotal, '0') > 0) {
        nextStatus = INVOICE_STATUSES.PARTIALLY_PAID;
      } else {
        nextStatus = INVOICE_STATUSES.ISSUED;
      }

      await invoice.update(
        {
          paid_amount: nextPaid,
          credited_amount: nextCredited,
          balance_due: nextBalance,
          status: nextStatus
        },
        { transaction }
      );

      if (prevStatus !== nextStatus) {
        await InvoiceStatusHistory.create(
          {
            organization_id: organizationId,
            invoice_id: invoice.id,
            from_status: prevStatus,
            to_status: nextStatus,
            reason: `Synchronized via domain event ${type}`
          },
          { transaction }
        );
      }

      await InvoiceActivity.create(
        {
          organization_id: organizationId,
          invoice_id: invoice.id,
          activity_type: type.includes('credit_note')
            ? INVOICE_ACTIVITY_TYPES.INVOICE_CREDIT_APPLIED
            : INVOICE_ACTIVITY_TYPES.INVOICE_PAYMENT_STATUS_SYNCED,
          title: `Settlement balance updated (${type})`,
          description: `Paid: ${nextPaid}, Credited: ${nextCredited}, Balance Due: ${nextBalance}`,
          metadata: { delta, paidAmount: nextPaid, creditedAmount: nextCredited, balanceDue: nextBalance }
        },
        { transaction }
      );

      if (dedupeId) {
        await ProcessedEvent.create(
          { event_id: dedupeId, event_type: type, processed_at: new Date() },
          { transaction }
        );
      }
    });
  }
}

let activeConsumerChannel = null;

export async function setupInvoiceEventConsumer() {
  const channel = getRabbitMQChannel();
  if (!channel) {
    logger.warn('RabbitMQ channel unavailable; skipping Invoices event consumer setup');
    return;
  }
  if (activeConsumerChannel === channel) {
    return;
  }
  activeConsumerChannel = channel;

  const exchangeName = 'vyapaar.events.topic';
  const dlxName = 'vyapaar.events.dlx';
  const queueName = 'invoices.domain-events';
  const dlqName = 'invoices.domain-events.dlq';

  try {
    await channel.assertQueue(dlqName, { durable: true });
    await channel.bindQueue(dlqName, dlxName, 'invoices.dlq');

    await channel.assertQueue(queueName, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': dlxName,
        'x-dead-letter-routing-key': 'invoices.dlq'
      }
    });

    const routingKeys = [
      'organization.suspended.v1',
      'organization.reactivated.v1',
      'membership.removed.v1',
      'membership.updated.v1',
      'payment.allocated.v1',
      'vyapaar.payment.allocated',
      'vyapaar.payment.allocated.v1',
      'payment.reversed.v1',
      'vyapaar.payment.reversed',
      'vyapaar.payment.reversed.v1',
      'credit_note.applied.v1'
    ];

    for (const key of routingKeys) {
      await channel.bindQueue(queueName, exchangeName, key);
    }

    await channel.consume(queueName, async (msg) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString());
        await handleInboundEvent(payload);
        channel.ack(msg);
      } catch (err) {
        logger.error({ err: err.message }, 'Failed processing inbound event in Invoices Service');
        channel.nack(msg, false, false);
      }
    });

    logger.info('Invoices Service event consumer registered cleanly');
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to register Invoices Service RabbitMQ consumer');
  }
}
