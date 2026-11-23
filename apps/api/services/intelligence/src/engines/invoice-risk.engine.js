import { RISK_BANDS } from '../constants/intelligence.constants.js';

/**
 * Deterministic Explainable Invoice Risk Scoring Engine
 * Evaluates 6 distinct, auditable risk factors to produce a 0–100 score and transparent rationale.
 */
export function calculateInvoiceRisk({
  invoice,
  customerProfile = null,
  brokenPromisesCount = 0,
  activeDisputesCount = 0,
  daysSinceLastActivity = 0
}) {
  const amountOutstanding = Number(invoice.balance_due || invoice.amount_outstanding || 0);
  const dueDate = new Date(invoice.due_date);
  const now = new Date();
  const daysOverdue = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));

  // 1. Days Overdue Factor (0 - 25 points)
  let daysOverdueScore = 0;
  if (daysOverdue > 90) daysOverdueScore = 25;
  else if (daysOverdue > 60) daysOverdueScore = 20;
  else if (daysOverdue > 30) daysOverdueScore = 15;
  else if (daysOverdue > 0) daysOverdueScore = 8;
  else daysOverdueScore = 0;

  // 2. Customer Payment History Factor (0 - 20 points)
  let customerHistoryScore = 5; // default moderate
  if (customerProfile) {
    const onTimeRate = Number(customerProfile.on_time_payment_rate || 100);
    if (onTimeRate >= 90) customerHistoryScore = 0;
    else if (onTimeRate >= 75) customerHistoryScore = 5;
    else if (onTimeRate >= 50) customerHistoryScore = 10;
    else if (onTimeRate >= 25) customerHistoryScore = 15;
    else customerHistoryScore = 20;
  }

  // 3. Broken Promises Factor (0 - 20 points)
  let brokenPromisesScore = 0;
  if (brokenPromisesCount >= 2) brokenPromisesScore = 20;
  else if (brokenPromisesCount === 1) brokenPromisesScore = 10;

  // 4. Financial Exposure Factor (0 - 15 points)
  // Evaluated in Indian INR context
  let exposureScore = 0;
  if (amountOutstanding > 100000) exposureScore = 15;
  else if (amountOutstanding > 50000) exposureScore = 10;
  else if (amountOutstanding > 20000) exposureScore = 5;
  else exposureScore = 2;

  // 5. Active Disputes Factor (0 - 10 points)
  const activeDisputesScore = activeDisputesCount > 0 ? 10 : 0;

  // 6. Collection Activity Factor (0 - 10 points)
  let collectionActivityScore = 0;
  if (daysSinceLastActivity > 21) collectionActivityScore = 10;
  else if (daysSinceLastActivity > 7) collectionActivityScore = 5;
  else collectionActivityScore = 0;

  const totalScore = Math.min(
    100,
    daysOverdueScore +
    customerHistoryScore +
    brokenPromisesScore +
    exposureScore +
    activeDisputesScore +
    collectionActivityScore
  );

  let riskBand = RISK_BANDS.LOW;
  if (totalScore > 75) riskBand = RISK_BANDS.CRITICAL;
  else if (totalScore > 50) riskBand = RISK_BANDS.HIGH;
  else if (totalScore > 25) riskBand = RISK_BANDS.MEDIUM;

  const factorScores = {
    days_overdue: {
      score: daysOverdueScore,
      max: 25,
      actual_days: daysOverdue,
      rationale: `${daysOverdue} days overdue contributes ${daysOverdueScore}/25 pts`
    },
    customer_history: {
      score: customerHistoryScore,
      max: 20,
      on_time_rate: customerProfile?.on_time_payment_rate || 100,
      rationale: `Customer on-time payment track record contributes ${customerHistoryScore}/20 pts`
    },
    broken_promises: {
      score: brokenPromisesScore,
      max: 20,
      broken_count: brokenPromisesCount,
      rationale: `${brokenPromisesCount} broken payment promise(s) contributes ${brokenPromisesScore}/20 pts`
    },
    financial_exposure: {
      score: exposureScore,
      max: 15,
      amount: amountOutstanding,
      rationale: `Outstanding balance of ₹${amountOutstanding.toLocaleString('en-IN')} contributes ${exposureScore}/15 pts`
    },
    active_disputes: {
      score: activeDisputesScore,
      max: 10,
      dispute_count: activeDisputesCount,
      rationale: `${activeDisputesCount} unresolved billing dispute(s) contributes ${activeDisputesScore}/10 pts`
    },
    collection_activity: {
      score: collectionActivityScore,
      max: 10,
      days_inactive: daysSinceLastActivity,
      rationale: `${daysSinceLastActivity} days since last debtor contact contributes ${collectionActivityScore}/10 pts`
    }
  };

  const invoiceRef = invoice.invoice_number || invoice.id || 'INV';
  const summary = `Invoice ${invoiceRef} risk assessed as ${riskBand.toUpperCase()} (${totalScore}/100) due to ${daysOverdue} days delay and ₹${amountOutstanding.toLocaleString('en-IN')} outstanding exposure.`;

  return {
    riskScore: totalScore,
    riskBand,
    factorScores,
    recommendationSummary: summary
  };
}
