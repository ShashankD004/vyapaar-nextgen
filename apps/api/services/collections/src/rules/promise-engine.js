import { PROMISE_STATUSES } from '../constants/collections.constants.js';
import { formatMoney, getCurrencyPrecision } from '@vyapaar/shared';

export class PromiseEngine {
  /**
   * Evaluate a promise-to-pay against authoritative payment allocation data from Payments Service.
   * A promise to pay is NEVER a payment and does NOT reduce invoice balances by itself.
   */
  static evaluatePromise(promise, paymentHistory = { allocations: [] }, asOfDate = new Date()) {
    const cur = promise.currency || 'INR';
    const precision = getCurrencyPrecision(cur);
    const promisedAmount = parseFloat(promise.promised_amount || '0');

    // Filter active allocations made against this invoice on or after promise received_at
    const promiseReceivedTime = new Date(promise.received_at || promise.created_at).getTime();
    const activeAllocations = (paymentHistory.allocations || []).filter((alloc) => {
      const isAllocActive = alloc.allocation_status === 'active' || alloc.status === 'active';
      const allocTime = new Date(alloc.allocated_at || alloc.created_at).getTime();
      return isAllocActive && allocTime >= promiseReceivedTime;
    });

    const totalAllocated = activeAllocations.reduce((sum, a) => {
      return sum + (parseFloat(a.allocated_amount) || 0);
    }, 0);

    const fulfilledFormatted = formatMoney(totalAllocated, precision);
    const todayStr = asOfDate.toISOString().split('T')[0];
    const isPastDue = promise.promised_payment_date < todayStr;

    if (totalAllocated >= promisedAmount && promisedAmount > 0) {
      return {
        status: PROMISE_STATUSES.FULFILLED,
        fulfilledAmount: fulfilledFormatted,
        isEvaluated: true,
        reason: `Full payment commitment of ${formatMoney(promisedAmount, precision)} received in authoritative allocations (${fulfilledFormatted})`
      };
    }

    if (isPastDue) {
      if (totalAllocated > 0) {
        return {
          status: PROMISE_STATUSES.PARTIALLY_FULFILLED,
          fulfilledAmount: fulfilledFormatted,
          isEvaluated: true,
          reason: `Deadline passed. Received partial allocation of ${fulfilledFormatted} out of promised ${formatMoney(promisedAmount, precision)}`
        };
      }
      return {
        status: PROMISE_STATUSES.BROKEN,
        fulfilledAmount: '0.00',
        isEvaluated: true,
        reason: `Deadline passed (${promise.promised_payment_date}) with zero payment received against commitment of ${formatMoney(promisedAmount, precision)}`
      };
    }

    // Pending deadline
    return {
      status: PROMISE_STATUSES.PENDING,
      fulfilledAmount: fulfilledFormatted,
      isEvaluated: false,
      reason: `Commitment of ${formatMoney(promisedAmount, precision)} is pending deadline (${promise.promised_payment_date}). Received so far: ${fulfilledFormatted}`
    };
  }
}
