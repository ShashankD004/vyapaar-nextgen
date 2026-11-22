import {
  MATCH_RULES,
  MATCH_WEIGHTS,
  DEFAULT_DATE_WINDOW_DAYS
} from '../constants/reconciliation.constants.js';

export class ConfidenceScorer {
  /**
   * Evaluates match candidate and returns transparent score breakdown & explanation.
   * @param {object} bankTx - BankTransaction object
   * @param {object} payment - Candidate payment from Payments Service
   * @param {object} options - Tolerances and config
   * @returns {{
   *   confidenceScore: number,
   *   ruleApplied: string,
   *   matchReason: string,
   *   scoringBreakdown: object,
   *   isMandatorySatisfied: boolean
   * }}
   */
  static scoreCandidate(bankTx, payment, options = {}) {
    const toleranceDays = options.toleranceDays || DEFAULT_DATE_WINDOW_DAYS;

    const breakdown = {
      referencePoints: 0,
      amountPoints: 0,
      currencyPoints: 0,
      datePoints: 0,
      payerPoints: 0
    };

    const reasons = [];

    // MANDATORY CONDITION 1: Currency Agreement
    const txCur = (bankTx.currency || '').toUpperCase();
    const payCur = (payment.currency || '').toUpperCase();
    if (txCur !== payCur) {
      return {
        confidenceScore: 0,
        ruleApplied: MATCH_RULES.SUGGESTED_CANDIDATE,
        matchReason: `Currency mismatch: Bank transaction currency (${txCur}) does not match payment currency (${payCur}).`,
        scoringBreakdown: breakdown,
        isMandatorySatisfied: false
      };
    }
    breakdown.currencyPoints = MATCH_WEIGHTS.CURRENCY_MATCH;
    reasons.push(`Currencies match (${txCur})`);

    // MANDATORY CONDITION 2: Amount Agreement (Exact Decimal Match)
    const txAmount = parseFloat(bankTx.amount).toFixed(2);
    const payAmount = parseFloat(payment.amount).toFixed(2);
    const amountsMatch = txAmount === payAmount;

    if (amountsMatch) {
      breakdown.amountPoints = MATCH_WEIGHTS.AMOUNT_MATCH;
      reasons.push(`Amounts match (${txAmount})`);
    } else {
      reasons.push(`Amount difference: Bank (${txAmount}) vs Payment (${payAmount})`);
    }

    // DATE PROXIMITY
    const txDate = new Date(bankTx.transaction_date);
    const payDate = new Date(payment.payment_date);
    const diffTime = Math.abs(txDate.getTime() - payDate.getTime());
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      breakdown.datePoints = 10;
      reasons.push('Same transaction date');
    } else if (diffDays <= 1) {
      breakdown.datePoints = 8;
      reasons.push('Date within 1 day');
    } else if (diffDays <= 2) {
      breakdown.datePoints = 6;
      reasons.push('Date within 2 days');
    } else if (diffDays <= toleranceDays) {
      breakdown.datePoints = 4;
      reasons.push(`Date within configured ${toleranceDays}-day window (${diffDays} days)`);
    } else {
      breakdown.datePoints = 0;
      reasons.push(`Date difference of ${diffDays} days exceeds ${toleranceDays}-day tolerance`);
    }

    // REFERENCE MATCHING
    const bankRef = (bankTx.transaction_reference || '').trim().toLowerCase();
    const bankDesc = (bankTx.description || '').trim().toLowerCase();
    const payRef = (payment.payment_reference || '').trim().toLowerCase();
    const payExtRef = (payment.external_reference || '').trim().toLowerCase();
    const payBankRef = (payment.bank_reference || '').trim().toLowerCase();

    let ruleApplied = MATCH_RULES.SUGGESTED_CANDIDATE;

    if (payRef && (bankRef === payRef || bankDesc.includes(payRef))) {
      breakdown.referencePoints = MATCH_WEIGHTS.REFERENCE_MATCH;
      reasons.push(`Exact payment reference match (${payment.payment_reference})`);
      ruleApplied = MATCH_RULES.EXACT_REFERENCE_AND_AMOUNT;
    } else if (
      (payExtRef && (bankRef === payExtRef || bankDesc.includes(payExtRef))) ||
      (payBankRef && (bankRef === payBankRef || bankDesc.includes(payBankRef)))
    ) {
      breakdown.referencePoints = 45;
      reasons.push(`Exact external bank reference match (${payExtRef || payBankRef})`);
      ruleApplied = MATCH_RULES.EXACT_EXTERNAL_REFERENCE;
    } else if (bankTx.external_transaction_id && bankTx.external_transaction_id === payment.id) {
      breakdown.referencePoints = 40;
      reasons.push('External transaction ID match');
      ruleApplied = MATCH_RULES.EXACT_EXTERNAL_REFERENCE;
    }

    // PAYER / COUNTERPARTY MATCHING
    const counterparty = (bankTx.counterparty_name || '').trim().toLowerCase();
    const customerName = (payment.customer_name_snapshot || payment.customer_name || '').trim().toLowerCase();

    if (customerName) {
      if (
        (counterparty && (counterparty === customerName || counterparty.includes(customerName))) ||
        bankDesc.includes(customerName)
      ) {
        breakdown.payerPoints = MATCH_WEIGHTS.PAYER_CONSISTENCY;
        reasons.push(`Customer name consistency (${payment.customer_name_snapshot || payment.customer_name})`);
        if (ruleApplied === MATCH_RULES.SUGGESTED_CANDIDATE && amountsMatch && diffDays <= toleranceDays) {
          ruleApplied = MATCH_RULES.PAYER_AND_AMOUNT;
        }
      }
    }

    if (ruleApplied === MATCH_RULES.SUGGESTED_CANDIDATE && amountsMatch && diffDays <= toleranceDays) {
      ruleApplied = MATCH_RULES.AMOUNT_AND_DATE_WINDOW;
    }

    const confidenceScore = Math.min(
      breakdown.referencePoints +
        breakdown.amountPoints +
        breakdown.currencyPoints +
        breakdown.datePoints +
        breakdown.payerPoints,
      100
    );

    const matchReason = `Matched with score ${confidenceScore}/100: ${reasons.join(', ')}.`;

    return {
      confidenceScore,
      ruleApplied,
      matchReason,
      scoringBreakdown: breakdown,
      isMandatorySatisfied: amountsMatch && txCur === payCur
    };
  }
}
