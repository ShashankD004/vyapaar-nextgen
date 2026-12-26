import crypto from 'node:crypto';
import { sequelize } from '../config/database.js';
import { paymentRepository } from '../repositories/payment.repository.js';
import { allocationRepository } from '../repositories/allocation.repository.js';
import { paymentReferenceRepository } from '../repositories/payment-reference.repository.js';
import { upstreamClientService } from './upstream-client.service.js';
import { paymentEventPublisher } from '../events/payment.publisher.js';
import { createCloudEvent, PAYMENT_EVENT_TYPES } from '../events/payment.events.js';
import {
  PaymentReversal,
  PaymentRefund,
  PaymentActivity
} from '../models/index.js';
import {
  PAYMENT_STATUSES,
  ALLOCATION_STATUSES,
  PAYMENT_ACTIVITY_TYPES,
  DEFAULT_CURRENCY
} from '../constants/payment.constants.js';
import {
  addDecimal,
  subDecimal,
  compareDecimal,
  sumDecimals,
  formatMoney,
  getCurrencyPrecision
} from '@vyapaar/shared';

export class PaymentService {
  /**
   * Records a new received customer payment with idempotency protection and atomic reference generation.
   */
  async recordPayment({
    organizationId,
    userId,
    payload,
    idempotencyKey,
    token
  }) {
    if (idempotencyKey) {
      const existing = await paymentRepository.findByIdempotencyKey(idempotencyKey, organizationId);
      if (existing) {
        return existing;
      }
    }

    const {
      customerId,
      amount,
      currency = DEFAULT_CURRENCY,
      paymentMethod,
      paymentDate = new Date().toISOString().slice(0, 10),
      externalReference,
      bankReference,
      notes,
      allocations: initialAllocations
    } = payload;

    const precision = getCurrencyPrecision(currency);
    const formattedAmount = formatMoney(amount, precision);

    if (compareDecimal(formattedAmount, '0') <= 0) {
      const err = new Error('Payment amount must be greater than zero');
      err.statusCode = 400;
      throw err;
    }

    // Validate customer upstream
    const customer = await upstreamClientService.getCustomer(customerId, organizationId, token);
    const customerNameSnapshot =
      customer.customer_name ||
      customer.display_name ||
      customer.name ||
      customer.legal_name ||
      customer.trade_name ||
      'Customer';

    return sequelize.transaction(async (transaction) => {
      // Concurrency-safe payment reference: PAY-XXXXXX
      const paymentReference = await paymentReferenceRepository.nextSequence(
        organizationId,
        'PAY',
        transaction
      );

      const payment = await paymentRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          customer_name_snapshot: customerNameSnapshot,
          payment_reference: paymentReference,
          external_reference: externalReference || null,
          bank_reference: bankReference || null,
          payment_date: paymentDate,
          amount: formattedAmount,
          allocated_amount: '0.00',
          currency: currency.toUpperCase(),
          payment_method: paymentMethod,
          payment_status: PAYMENT_STATUSES.UNALLOCATED,
          notes: notes || null,
          idempotency_key: idempotencyKey || null,
          created_by: userId,
          updated_by: userId
        },
        { transaction }
      );

      await PaymentActivity.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          activity_type: PAYMENT_ACTIVITY_TYPES.PAYMENT_CREATED,
          title: `Payment ${paymentReference} Recorded`,
          description: `Recorded payment of ${payment.currency} ${payment.amount} via ${payment.payment_method}.`,
          metadata: {
            amount: payment.amount,
            currency: payment.currency,
            payment_method: payment.payment_method,
            external_reference: payment.external_reference
          },
          performed_by: userId
        },
        { transaction }
      );

      // Transactional Outbox event
      const createdEvent = createCloudEvent({
        type: PAYMENT_EVENT_TYPES.PAYMENT_CREATED,
        organizationId,
        aggregateId: payment.id,
        data: {
          payment_id: payment.id,
          payment_reference: payment.payment_reference,
          customer_id: payment.customer_id,
          customer_name: customerNameSnapshot,
          amount: payment.amount,
          currency: payment.currency,
          payment_method: payment.payment_method,
          payment_date: payment.payment_date,
          created_by: userId
        }
      });

      await paymentEventPublisher.recordOutboxEvent(
        {
          organizationId,
          eventId: createdEvent.id,
          eventType: createdEvent.type,
          aggregateId: payment.id,
          payload: createdEvent
        },
        transaction
      );

      // If initial allocations provided, execute them within the same atomic transaction
      if (Array.isArray(initialAllocations) && initialAllocations.length > 0) {
        await this._executeAllocations({
          payment,
          allocations: initialAllocations,
          organizationId,
          userId,
          token,
          transaction
        });
      }

      return payment;
    }).then(async (payment) => {
      // Dispatch pending outbox records asynchronously
      paymentEventPublisher.dispatchPendingOutboxEvents().catch(() => {});
      return paymentRepository.findById(payment.id, organizationId);
    });
  }

  /**
   * Allocates an existing payment across one or more outstanding invoices.
   */
  async allocatePayment({
    organizationId,
    userId,
    paymentId,
    allocations,
    token
  }) {
    if (!Array.isArray(allocations) || allocations.length === 0) {
      const err = new Error('Allocations array must contain at least one allocation');
      err.statusCode = 400;
      throw err;
    }

    return sequelize.transaction(async (transaction) => {
      const payment = await paymentRepository.findById(paymentId, organizationId, {
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (!payment) {
        const err = new Error('Payment not found');
        err.statusCode = 404;
        throw err;
      }

      if (payment.payment_status === PAYMENT_STATUSES.REVERSED) {
        const err = new Error('Cannot allocate a reversed payment');
        err.statusCode = 400;
        throw err;
      }

      await this._executeAllocations({
        payment,
        allocations,
        organizationId,
        userId,
        token,
        transaction
      });

      return payment;
    }).then(async (payment) => {
      paymentEventPublisher.dispatchPendingOutboxEvents().catch(() => {});
      return paymentRepository.findById(payment.id, organizationId);
    });
  }

  /**
   * Internal routine for executing and validating invoice allocations.
   */
  async _executeAllocations({
    payment,
    allocations,
    organizationId,
    userId,
    token,
    transaction
  }) {
    const precision = getCurrencyPrecision(payment.currency);
    const remainingAllocatable = subDecimal(payment.amount, payment.allocated_amount);

    let totalRequested = '0.00';
    for (const alloc of allocations) {
      const allocAmount = formatMoney(alloc.amount, precision);
      if (compareDecimal(allocAmount, '0') <= 0) {
        const err = new Error('Allocation amount must be greater than zero');
        err.statusCode = 400;
        throw err;
      }
      totalRequested = addDecimal(totalRequested, allocAmount);
    }

    if (compareDecimal(totalRequested, remainingAllocatable) > 0) {
      const err = new Error(
        `Total allocation amount (${totalRequested}) exceeds remaining unallocated payment balance (${remainingAllocatable})`
      );
      err.statusCode = 400;
      throw err;
    }

    let newlyAllocatedTotal = '0.00';

    for (const alloc of allocations) {
      const allocAmount = formatMoney(alloc.amount, precision);
      const invoice = await upstreamClientService.getInvoice(alloc.invoiceId, organizationId, token);

      if (!invoice) {
        const err = new Error(`Invoice ${alloc.invoiceId} not found`);
        err.statusCode = 404;
        throw err;
      }

      // Currency check
      if (invoice.currency && invoice.currency.toUpperCase() !== payment.currency.toUpperCase()) {
        const err = new Error(
          `Currency mismatch: Payment is ${payment.currency} but Invoice is ${invoice.currency}`
        );
        err.statusCode = 400;
        throw err;
      }

      // Status check
      if (invoice.status === 'draft' || invoice.status === 'voided') {
        const err = new Error(
          `Cannot allocate payment to invoice with status "${invoice.status}"`
        );
        err.statusCode = 400;
        throw err;
      }

      // Balance check
      const currentBalance = formatMoney(invoice.balance_due ?? invoice.balanceDue ?? '0.00', precision);
      if (compareDecimal(allocAmount, currentBalance) > 0) {
        const err = new Error(
          `Allocation amount (${allocAmount}) exceeds invoice balance due (${currentBalance}) for invoice ${invoice.invoice_number || alloc.invoiceId}`
        );
        err.statusCode = 400;
        throw err;
      }

      const invoiceNumberSnapshot = invoice.invoice_number || invoice.invoiceNumber || 'INV-UNKNOWN';

      const allocationRecord = await allocationRepository.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          invoice_id: alloc.invoiceId,
          invoice_number_snapshot: invoiceNumberSnapshot,
          allocated_amount: allocAmount,
          currency: payment.currency,
          allocation_status: ALLOCATION_STATUSES.ACTIVE,
          allocated_at: new Date(),
          allocated_by: userId
        },
        { transaction }
      );

      newlyAllocatedTotal = addDecimal(newlyAllocatedTotal, allocAmount);

      await PaymentActivity.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          activity_type: PAYMENT_ACTIVITY_TYPES.PAYMENT_ALLOCATED,
          title: `Payment Allocated to Invoice ${invoiceNumberSnapshot}`,
          description: `Allocated ${payment.currency} ${allocAmount} to invoice ${invoiceNumberSnapshot}.`,
          metadata: {
            allocation_id: allocationRecord.id,
            invoice_id: alloc.invoiceId,
            invoice_number: invoiceNumberSnapshot,
            allocated_amount: allocAmount
          },
          performed_by: userId
        },
        { transaction }
      );

      // CloudEvent for Invoices Service synchronization
      const allocatedEvent = createCloudEvent({
        type: PAYMENT_EVENT_TYPES.PAYMENT_ALLOCATED,
        organizationId,
        aggregateId: payment.id,
        data: {
          payment_id: payment.id,
          payment_reference: payment.payment_reference,
          allocation_id: allocationRecord.id,
          invoice_id: alloc.invoiceId,
          invoice_number: invoiceNumberSnapshot,
          allocated_amount: allocAmount,
          currency: payment.currency,
          allocated_at: allocationRecord.allocated_at,
          allocated_by: userId
        }
      });

      await paymentEventPublisher.recordOutboxEvent(
        {
          organizationId,
          eventId: allocatedEvent.id,
          eventType: allocatedEvent.type,
          aggregateId: payment.id,
          payload: allocatedEvent
        },
        transaction
      );
    }

    const nextAllocatedAmount = addDecimal(payment.allocated_amount, newlyAllocatedTotal);
    let nextStatus = PAYMENT_STATUSES.PARTIALLY_ALLOCATED;

    if (compareDecimal(nextAllocatedAmount, payment.amount) >= 0) {
      nextStatus = PAYMENT_STATUSES.FULLY_ALLOCATED;
    } else if (compareDecimal(nextAllocatedAmount, '0') === 0) {
      nextStatus = PAYMENT_STATUSES.UNALLOCATED;
    }

    await payment.update(
      {
        allocated_amount: nextAllocatedAmount,
        payment_status: nextStatus,
        updated_by: userId
      },
      { transaction }
    );
  }

  /**
   * Controlled reversal of an individual allocation.
   * Restores payment allocatable amount, restores invoice balance due, and never deletes history.
   */
  async reverseAllocation({
    organizationId,
    userId,
    allocationId,
    reason
  }) {
    if (!reason || !reason.trim()) {
      const err = new Error('A reversal reason is strictly required');
      err.statusCode = 400;
      throw err;
    }

    return sequelize.transaction(async (transaction) => {
      const allocation = await allocationRepository.findById(allocationId, organizationId, {
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (!allocation) {
        const err = new Error('Allocation not found');
        err.statusCode = 404;
        throw err;
      }

      if (allocation.allocation_status === ALLOCATION_STATUSES.REVERSED) {
        const err = new Error('Allocation is already reversed');
        err.statusCode = 400;
        throw err;
      }

      const payment = await paymentRepository.findById(allocation.payment_id, organizationId, {
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (!payment) {
        const err = new Error('Associated payment not found');
        err.statusCode = 404;
        throw err;
      }

      if (payment.payment_status === PAYMENT_STATUSES.REVERSED) {
        const err = new Error('Cannot reverse allocation for an already reversed payment');
        err.statusCode = 400;
        throw err;
      }

      await allocation.update(
        {
          allocation_status: ALLOCATION_STATUSES.REVERSED,
          reversed_at: new Date(),
          reversed_by: userId,
          reversal_reason: reason.trim()
        },
        { transaction }
      );

      const restoredAllocated = subDecimal(payment.allocated_amount, allocation.allocated_amount);
      const finalAllocated = compareDecimal(restoredAllocated, '0') <= 0 ? '0.00' : restoredAllocated;

      let nextStatus = PAYMENT_STATUSES.PARTIALLY_ALLOCATED;
      if (compareDecimal(finalAllocated, '0') === 0) {
        nextStatus = PAYMENT_STATUSES.UNALLOCATED;
      } else if (compareDecimal(finalAllocated, payment.amount) >= 0) {
        nextStatus = PAYMENT_STATUSES.FULLY_ALLOCATED;
      }

      await payment.update(
        {
          allocated_amount: finalAllocated,
          payment_status: nextStatus,
          updated_by: userId
        },
        { transaction }
      );

      await PaymentActivity.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          activity_type: PAYMENT_ACTIVITY_TYPES.ALLOCATION_REVERSED,
          title: `Allocation to Invoice ${allocation.invoice_number_snapshot} Reversed`,
          description: `Reversed allocation of ${allocation.currency} ${allocation.allocated_amount}. Reason: ${reason.trim()}`,
          metadata: {
            allocation_id: allocation.id,
            invoice_id: allocation.invoice_id,
            invoice_number: allocation.invoice_number_snapshot,
            reversal_amount: allocation.allocated_amount,
            reason: reason.trim()
          },
          performed_by: userId
        },
        { transaction }
      );

      // Emit CloudEvent to notify Invoices Service to restore invoice balance due
      const reversedEvent = createCloudEvent({
        type: PAYMENT_EVENT_TYPES.PAYMENT_ALLOCATION_REVERSED,
        organizationId,
        aggregateId: payment.id,
        data: {
          payment_id: payment.id,
          payment_reference: payment.payment_reference,
          allocation_id: allocation.id,
          invoice_id: allocation.invoice_id,
          invoice_number: allocation.invoice_number_snapshot,
          allocated_amount: allocation.allocated_amount,
          amount: allocation.allocated_amount,
          currency: allocation.currency,
          reversed_at: allocation.reversed_at,
          reversed_by: userId,
          reason: reason.trim()
        }
      });

      await paymentEventPublisher.recordOutboxEvent(
        {
          organizationId,
          eventId: reversedEvent.id,
          eventType: reversedEvent.type,
          aggregateId: payment.id,
          payload: reversedEvent
        },
        transaction
      );

      return {
        allocation,
        payment
      };
    }).then(async (result) => {
      paymentEventPublisher.dispatchPendingOutboxEvents().catch(() => {});
      return result;
    });
  }

  /**
   * Controlled reversal of an entire payment record.
   * Atomically reverses active allocations, restores invoice obligations, and records audit trail.
   */
  async reversePayment({
    organizationId,
    userId,
    paymentId,
    reason,
    externalReference
  }) {
    if (!reason || !reason.trim()) {
      const err = new Error('A reversal reason is strictly required to reverse a payment');
      err.statusCode = 400;
      throw err;
    }

    return sequelize.transaction(async (transaction) => {
      const payment = await paymentRepository.findById(paymentId, organizationId, {
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (!payment) {
        const err = new Error('Payment not found');
        err.statusCode = 404;
        throw err;
      }

      if (payment.payment_status === PAYMENT_STATUSES.REVERSED) {
        const err = new Error('Payment is already reversed');
        err.statusCode = 400;
        throw err;
      }

      // Reverse any active allocations first
      const activeAllocations = await allocationRepository.getActiveAllocationsByPaymentId(
        payment.id,
        organizationId,
        { transaction }
      );

      for (const alloc of activeAllocations) {
        await alloc.update(
          {
            allocation_status: ALLOCATION_STATUSES.REVERSED,
            reversed_at: new Date(),
            reversed_by: userId,
            reversal_reason: `Reversed via payment reversal: ${reason.trim()}`
          },
          { transaction }
        );

        // Emit event to restore invoice balance due
        const allocRevEvent = createCloudEvent({
          type: PAYMENT_EVENT_TYPES.PAYMENT_ALLOCATION_REVERSED,
          organizationId,
          aggregateId: payment.id,
          data: {
            payment_id: payment.id,
            allocation_id: alloc.id,
            invoice_id: alloc.invoice_id,
            invoice_number: alloc.invoice_number_snapshot,
            allocated_amount: alloc.allocated_amount,
            amount: alloc.allocated_amount,
            currency: alloc.currency,
            reversed_at: new Date(),
            reversed_by: userId,
            reason: `Reversed via payment reversal: ${reason.trim()}`
          }
        });

        await paymentEventPublisher.recordOutboxEvent(
          {
            organizationId,
            eventId: allocRevEvent.id,
            eventType: allocRevEvent.type,
            aggregateId: payment.id,
            payload: allocRevEvent
          },
          transaction
        );
      }

      const reversalReference = `REV-${payment.payment_reference}-01`;

      const reversal = await PaymentReversal.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          reversal_reference: reversalReference,
          reversal_amount: payment.amount,
          reversal_reason: reason.trim(),
          reversal_status: 'completed',
          reversed_at: new Date(),
          reversed_by: userId,
          external_reference: externalReference || null
        },
        { transaction }
      );

      await payment.update(
        {
          payment_status: PAYMENT_STATUSES.REVERSED,
          allocated_amount: '0.00',
          updated_by: userId
        },
        { transaction }
      );

      await PaymentActivity.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          activity_type: PAYMENT_ACTIVITY_TYPES.PAYMENT_REVERSED,
          title: `Payment ${payment.payment_reference} Reversed`,
          description: `Entire payment reversed. Reason: ${reason.trim()}`,
          metadata: {
            reversal_id: reversal.id,
            reversal_reference: reversalReference,
            reversal_amount: payment.amount,
            reason: reason.trim()
          },
          performed_by: userId
        },
        { transaction }
      );

      const paymentRevEvent = createCloudEvent({
        type: PAYMENT_EVENT_TYPES.PAYMENT_REVERSED,
        organizationId,
        aggregateId: payment.id,
        data: {
          payment_id: payment.id,
          payment_reference: payment.payment_reference,
          customer_id: payment.customer_id,
          reversal_id: reversal.id,
          reversal_reference: reversalReference,
          reversal_amount: payment.amount,
          currency: payment.currency,
          reason: reason.trim(),
          reversed_at: reversal.reversed_at,
          reversed_by: userId
        }
      });

      await paymentEventPublisher.recordOutboxEvent(
        {
          organizationId,
          eventId: paymentRevEvent.id,
          eventType: paymentRevEvent.type,
          aggregateId: payment.id,
          payload: paymentRevEvent
        },
        transaction
      );

      return {
        payment,
        reversal
      };
    }).then(async (result) => {
      paymentEventPublisher.dispatchPendingOutboxEvents().catch(() => {});
      return paymentRepository.findById(paymentId, organizationId);
    });
  }

  /**
   * Records a payment refund, bounded strictly by eligible unallocated balance.
   */
  async recordRefund({
    organizationId,
    userId,
    paymentId,
    amount,
    reason
  }) {
    if (!reason || !reason.trim()) {
      const err = new Error('A refund reason is required');
      err.statusCode = 400;
      throw err;
    }

    return sequelize.transaction(async (transaction) => {
      const payment = await paymentRepository.findById(paymentId, organizationId, {
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (!payment) {
        const err = new Error('Payment not found');
        err.statusCode = 404;
        throw err;
      }

      if (payment.payment_status === PAYMENT_STATUSES.REVERSED) {
        const err = new Error('Cannot refund a reversed payment');
        err.statusCode = 400;
        throw err;
      }

      const precision = getCurrencyPrecision(payment.currency);
      const refundAmount = formatMoney(amount, precision);

      if (compareDecimal(refundAmount, '0') <= 0) {
        const err = new Error('Refund amount must be greater than zero');
        err.statusCode = 400;
        throw err;
      }

      const unallocated = subDecimal(payment.amount, payment.allocated_amount);
      if (compareDecimal(refundAmount, unallocated) > 0) {
        const err = new Error(
          `Refund amount (${refundAmount}) exceeds eligible unallocated balance (${unallocated})`
        );
        err.statusCode = 400;
        throw err;
      }

      const refundReference = `REF-${payment.payment_reference}-${Date.now().toString().slice(-4)}`;

      const refund = await PaymentRefund.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          refund_reference: refundReference,
          refund_amount: refundAmount,
          refund_reason: reason.trim(),
          refund_status: 'completed',
          refunded_at: new Date(),
          refunded_by: userId
        },
        { transaction }
      );

      // Account for refunded funds in allocated_amount so they can never be re-allocated
      const nextAllocated = addDecimal(payment.allocated_amount, refundAmount);
      let nextStatus = payment.payment_status;
      if (compareDecimal(nextAllocated, payment.amount) >= 0) {
        nextStatus = PAYMENT_STATUSES.FULLY_ALLOCATED;
      } else {
        nextStatus = PAYMENT_STATUSES.PARTIALLY_ALLOCATED;
      }

      await payment.update(
        {
          allocated_amount: nextAllocated,
          payment_status: nextStatus,
          updated_by: userId
        },
        { transaction }
      );

      await PaymentActivity.create(
        {
          organization_id: organizationId,
          payment_id: payment.id,
          activity_type: PAYMENT_ACTIVITY_TYPES.REFUND_RECORDED,
          title: `Refund ${refundReference} Processed`,
          description: `Refunded ${payment.currency} ${refundAmount}. Reason: ${reason.trim()}`,
          metadata: {
            refund_id: refund.id,
            refund_reference: refundReference,
            refund_amount: refundAmount,
            reason: reason.trim()
          },
          performed_by: userId
        },
        { transaction }
      );

      const refundEvent = createCloudEvent({
        type: PAYMENT_EVENT_TYPES.PAYMENT_REFUND_RECORDED,
        organizationId,
        aggregateId: payment.id,
        data: {
          payment_id: payment.id,
          refund_id: refund.id,
          refund_reference: refundReference,
          refund_amount: refundAmount,
          currency: payment.currency,
          refunded_at: refund.refunded_at,
          refunded_by: userId,
          reason: reason.trim()
        }
      });

      await paymentEventPublisher.recordOutboxEvent(
        {
          organizationId,
          eventId: refundEvent.id,
          eventType: refundEvent.type,
          aggregateId: payment.id,
          payload: refundEvent
        },
        transaction
      );

      return {
        payment,
        refund
      };
    }).then(async (result) => {
      paymentEventPublisher.dispatchPendingOutboxEvents().catch(() => {});
      const updated = await paymentRepository.findById(paymentId, organizationId);
      const latestRefund = (updated?.refunds || []).slice(-1)[0] || result.refund;
      return {
        payment: updated,
        refund: latestRefund
      };
    });
  }

  /**
   * Generates a printable receipt representation for a recorded payment.
   */
  async generateReceipt(paymentId, organizationId, options = {}) {
    const payment = await paymentRepository.findById(paymentId, organizationId);
    if (!payment) {
      const err = new Error('Payment not found');
      err.statusCode = 404;
      throw err;
    }

    const unallocated = subDecimal(payment.amount, payment.allocated_amount);
    const unallocatedAmount = compareDecimal(unallocated, '0') > 0 ? unallocated : '0.00';

    const receipt = {
      receiptNumber: `REC-${payment.payment_reference}`,
      paymentReference: payment.payment_reference,
      date: payment.payment_date,
      customer: {
        id: payment.customer_id,
        name: payment.customer_name || payment.getDataValue?.('customer_name') || payment.customer_name_snapshot
      },
      paymentDetails: {
        amount: payment.amount,
        allocatedAmount: payment.allocated_amount,
        unallocatedAmount,
        currency: payment.currency,
        method: payment.payment_method,
        status: payment.payment_status,
        externalReference: payment.external_reference,
        bankReference: payment.bank_reference,
        notes: payment.notes
      },
      allocations: (payment.allocations || []).map((a) => ({
        id: a.id,
        invoiceId: a.invoice_id,
        invoiceNumber: a.invoice_number_snapshot,
        amount: a.allocated_amount,
        currency: a.currency,
        status: a.allocation_status,
        date: a.allocated_at
      })),
      reversals: (payment.reversals || []).map((r) => ({
        id: r.id,
        reference: r.reversal_reference,
        amount: r.reversal_amount,
        reason: r.reversal_reason,
        date: r.reversed_at
      })),
      refunds: (payment.refunds || []).map((rf) => ({
        id: rf.id,
        reference: rf.refund_reference,
        amount: rf.refund_amount,
        reason: rf.refund_reason,
        date: rf.refunded_at
      })),
      generatedAt: new Date().toISOString()
    };

    return receipt;
  }
}

export const paymentService = new PaymentService();
