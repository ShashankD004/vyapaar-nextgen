import { Op } from 'sequelize';
import { ProcessedEvent, CollectionCase, CollectionPromise } from '../models/index.js';
import { CASE_STATUSES, PROMISE_STATUSES } from '../constants/collections.constants.js';
import { PromiseEngine } from '../rules/promise-engine.js';
import { upstreamClient } from '../services/upstream-client.service.js';
import { logger } from '@vyapaar/shared';

export class CollectionsConsumer {
  static async handleInboundEvent(event) {
    if (!event || !event.id) {
      return { skipped: true, reason: 'missing_id' };
    }

    // Idempotent deduplication check
    const existing = await ProcessedEvent.findByPk(event.id);
    if (existing) {
      return { skipped: true, reason: 'already_processed' };
    }

    const eventType = event.type || '';
    const payload = event.data || {};
    const organizationId = payload.organizationId || payload.organization_id;

    try {
      if (eventType.startsWith('payment.allocated') || eventType.startsWith('payment.created') || eventType.startsWith('vyapaar.payment.allocated')) {
        const invoiceId = payload.invoiceId || payload.invoice_id;
        if (invoiceId && organizationId) {
          // Check if there are active promises on this invoice
          const promises = await CollectionPromise.findAll({
            where: {
              organization_id: organizationId,
              invoice_id: invoiceId,
              promise_status: PROMISE_STATUSES.PENDING
            }
          });

          if (promises.length > 0) {
            const history = await upstreamClient.getInvoicePaymentHistory(invoiceId, organizationId);
            for (const p of promises) {
              const evalResult = PromiseEngine.evaluatePromise(p, history);
              if (evalResult.isEvaluated && evalResult.status !== p.promise_status) {
                p.promise_status = evalResult.status;
                p.fulfilled_amount = evalResult.fulfilledAmount;
                p.evaluated_at = new Date();
                await p.save();
                logger.info(`[Consumer] Promise ${p.id} transitioned to ${evalResult.status} due to payment event`);
              }
            }
          }

          // Check if related collection case is eligible for resolution
          const c = await CollectionCase.findOne({
            where: {
              organization_id: organizationId,
              invoice_id: invoiceId,
              case_status: {
                [Op.notIn]: [CASE_STATUSES.RESOLVED, CASE_STATUSES.CLOSED]
              }
            }
          });
          if (c) {
            const inv = await upstreamClient.getInvoice(invoiceId, organizationId);
            if (inv && (inv.status === 'paid' || parseFloat(inv.balance_due || '0') <= 0)) {
              c.case_status = CASE_STATUSES.RESOLVED;
              c.closed_at = new Date();
              c.closure_reason = 'Invoice fully paid according to payment allocation event';
              await c.save();
              logger.info(`[Consumer] Case ${c.case_reference} automatically resolved due to payment allocation`);
            }
          }
        }
      }

      if (eventType.startsWith('invoice.voided') || eventType.startsWith('vyapaar.invoice.voided')) {
        const invoiceId = payload.invoiceId || payload.invoice_id;
        if (invoiceId && organizationId) {
          const c = await CollectionCase.findOne({
            where: {
              organization_id: organizationId,
              invoice_id: invoiceId
            }
          });
          if (c && !['resolved', 'closed'].includes(c.case_status)) {
            c.case_status = CASE_STATUSES.CLOSED;
            c.closed_at = new Date();
            c.closure_reason = `Invoice voided: ${payload.voidReason || 'Administrative void'}`;
            await c.save();
            logger.info(`[Consumer] Closed collection case ${c.case_reference} due to invoice.voided`);
          }
        }
      }

      // Mark processed
      await ProcessedEvent.create({
        event_id: event.id,
        consumer_name: 'collections-inbound-consumer',
        processed_at: new Date()
      });

      return { success: true, eventType };
    } catch (err) {
      logger.error(`[CollectionsConsumer] Error processing event ${event.id}:`, err);
      throw err;
    }
  }
}

export const handleInboundEvent = CollectionsConsumer.handleInboundEvent;
