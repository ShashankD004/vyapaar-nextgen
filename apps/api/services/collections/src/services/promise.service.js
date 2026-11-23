import { sequelize } from '../config/database.js';
import { PromiseRepository } from '../repositories/promise.repository.js';
import { CaseRepository } from '../repositories/case.repository.js';
import { TaskRepository } from '../repositories/task.repository.js';
import { PromiseEngine } from '../rules/promise-engine.js';
import { upstreamClient } from './upstream-client.service.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import {
  createPromiseReceivedEvent,
  createPromiseFulfilledEvent,
  createPromiseBrokenEvent
} from '../events/collections.events.js';
import { PROMISE_STATUSES, PROMISE_SOURCES, TASK_TYPES, TASK_STATUSES, PRIORITIES, COLLECTION_EVENTS } from '../constants/collections.constants.js';

export class PromiseService {
  static async createPromise(organizationId, promiseData, user = {}, correlationId = null) {
    const {
      caseId,
      customerId,
      invoiceId,
      promisedAmount,
      currency = 'INR',
      promisedPaymentDate,
      promiseSource = PROMISE_SOURCES.PHONE_CALL,
      notes
    } = promiseData;

    const amountNum = parseFloat(promisedAmount);
    if (!amountNum || amountNum <= 0) {
      const err = new Error('Promised amount must be a positive number');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    const c = await CaseRepository.findById(caseId, organizationId);
    if (!c) {
      const err = new Error('Collection case not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }

    // Verify invoice & outstanding balance
    const invoice = await upstreamClient.getInvoice(invoiceId, organizationId);
    if (!invoice) {
      const err = new Error('Invoice not found or does not belong to this organization');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }

    const balanceDue = parseFloat(invoice.balance_due || '0');
    if (amountNum > balanceDue) {
      const err = new Error(`Promised amount (${amountNum}) cannot exceed invoice balance due (${balanceDue})`);
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    return sequelize.transaction(async (tx) => {
      const promise = await PromiseRepository.createPromise(
        {
          organization_id: organizationId,
          collection_case_id: caseId,
          customer_id: customerId || c.customer_id,
          invoice_id: invoiceId,
          promised_amount: promisedAmount,
          currency: currency || invoice.currency || 'INR',
          promised_payment_date: promisedPaymentDate,
          promise_status: PROMISE_STATUSES.PENDING,
          promise_source: promiseSource,
          notes: notes || null,
          created_by: user.id || user.sub,
          received_at: new Date()
        },
        { transaction: tx }
      );

      await c.update(
        {
          case_status: 'promise_received',
          next_follow_up_at: new Date(promisedPaymentDate)
        },
        { transaction: tx }
      );

      await CaseRepository.recordHistory(
        {
          organization_id: organizationId,
          collection_case_id: c.id,
          action: 'promise_received',
          new_state: {
            promiseId: promise.id,
            promisedAmount,
            promisedDate: promisedPaymentDate
          },
          reason: `Customer committed to pay ${promisedAmount} ${currency} on ${promisedPaymentDate}`,
          performed_by: user.id || user.sub,
          performed_by_name: user.name || user.email || 'Agent'
        },
        { transaction: tx }
      );

      const event = createPromiseReceivedEvent(promise, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.PROMISE_RECEIVED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return promise;
    });
  }

  static async getPromiseById(id, organizationId) {
    const p = await PromiseRepository.findById(id, organizationId);
    if (!p) {
      const err = new Error('Promise-to-pay record not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }
    return p;
  }

  static async listPromises(organizationId, filters = {}, pagination = {}) {
    return PromiseRepository.listPromises(organizationId, filters, pagination);
  }

  static async cancelPromise(id, organizationId, reason = 'Cancelled by user') {
    const p = await this.getPromiseById(id, organizationId);
    if (p.promise_status === PROMISE_STATUSES.FULFILLED) {
      const err = new Error('Cannot cancel an already fulfilled payment promise');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }
    return p.update({
      promise_status: PROMISE_STATUSES.CANCELLED,
      notes: p.notes ? `${p.notes} [Cancelled: ${reason}]` : `[Cancelled: ${reason}]`
    });
  }

  /**
   * Evaluate all past-due pending promises against authoritative payment allocations
   */
  static async evaluatePendingPromises(organizationId = null, asOfDate = new Date(), correlationId = null) {
    const promises = await PromiseRepository.findPendingPromisesPassedDue(organizationId, asOfDate);
    const results = [];

    for (const p of promises) {
      const orgId = p.organization_id;
      const history = await upstreamClient.getInvoicePaymentHistory(p.invoice_id, orgId);
      const evalResult = PromiseEngine.evaluatePromise(p, history, asOfDate);

      if (evalResult.isEvaluated && evalResult.status !== p.promise_status) {
        await sequelize.transaction(async (tx) => {
          await p.update(
            {
              promise_status: evalResult.status,
              fulfilled_amount: evalResult.fulfilledAmount,
              evaluated_at: new Date()
            },
            { transaction: tx }
          );

          if (evalResult.status === PROMISE_STATUSES.FULFILLED) {
            const event = createPromiseFulfilledEvent(p, correlationId);
            await OutboxEvent.create(
              {
                topic: 'vyapaar.events.topic',
                routing_key: COLLECTION_EVENTS.PROMISE_FULFILLED,
                payload: event,
                status: 'pending'
              },
              { transaction: tx }
            );
          } else if (evalResult.status === PROMISE_STATUSES.BROKEN) {
            const event = createPromiseBrokenEvent(p, correlationId);
            await OutboxEvent.create(
              {
                topic: 'vyapaar.events.topic',
                routing_key: COLLECTION_EVENTS.PROMISE_BROKEN,
                payload: event,
                status: 'pending'
              },
              { transaction: tx }
            );

            // Create high priority follow-up task
            await TaskRepository.createTask(
              {
                organization_id: orgId,
                collection_case_id: p.collection_case_id,
                customer_id: p.customer_id,
                invoice_id: p.invoice_id,
                task_type: TASK_TYPES.PROMISE_FOLLOW_UP,
                task_title: `Breached Payment Promise: ${p.promised_amount} ${p.currency}`,
                description: `Promise deadline of ${p.promised_payment_date} expired with zero allocated payments. Urgent recovery action required.`,
                priority: PRIORITIES.CRITICAL,
                task_status: TASK_STATUSES.PENDING,
                due_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
                created_by: p.created_by
              },
              { transaction: tx }
            );
          }
        });

        results.push({ promiseId: p.id, status: evalResult.status, reason: evalResult.reason });
      }
    }

    return results;
  }
}
