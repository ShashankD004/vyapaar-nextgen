import { RISK_BANDS } from '../constants/intelligence.constants.js';

/**
 * Customer Behaviour Analysis Engine
 * Calculates customer payment reliability, delay averages, and behavioral risk scores.
 */
export function calculateCustomerBehaviour({
  invoices = [],
  payments = [],
  promises = [],
  disputes = [],
  outstandingBalance = 0,
  currency = 'INR'
}) {
  // 1. Average Payment Delay (days) for paid invoices
  let totalDelayDays = 0;
  let delaySampleCount = 0;
  let onTimeCount = 0;
  let paidCount = 0;

  for (const inv of invoices) {
    if (inv.status === 'paid' && inv.due_date && inv.paid_at) {
      paidCount++;
      const due = new Date(inv.due_date).getTime();
      const paid = new Date(inv.paid_at).getTime();
      const diffDays = Math.round((paid - due) / (1000 * 60 * 60 * 24));
      
      totalDelayDays += Math.max(0, diffDays);
      delaySampleCount++;
      if (diffDays <= 0) {
        onTimeCount++;
      }
    }
  }

  const avgDelayDays = delaySampleCount > 0 ? Number((totalDelayDays / delaySampleCount).toFixed(2)) : 0.0;
  const onTimePaymentRate = paidCount > 0 ? Number(((onTimeCount / paidCount) * 100).toFixed(2)) : 100.0;

  // 2. Promise Fulfillment Rate
  const fulfilledPromises = promises.filter((p) => p.status === 'fulfilled').length;
  const brokenPromises = promises.filter((p) => p.status === 'broken').length;
  const evaluatedPromises = fulfilledPromises + brokenPromises;
  const promiseFulfillmentRate = evaluatedPromises > 0
    ? Number(((fulfilledPromises / evaluatedPromises) * 100).toFixed(2))
    : 100.0;

  // 3. Dispute Frequency Rate
  const totalInvoicesCount = invoices.length || 1;
  const disputeCount = disputes.length;
  const disputeFrequencyRate = Number(((disputeCount / totalInvoicesCount) * 100).toFixed(2));

  // 4. Behavioural Risk Score (0 - 100)
  // Higher score = higher default/delinquency risk
  let riskScore = 0;
  // Delay penalty: up to 35 pts (e.g. 35 days delay = 35 pts)
  riskScore += Math.min(35, Math.round(avgDelayDays * 0.7));
  // On-time penalty: up to 30 pts for low on-time rate
  riskScore += Math.round((100 - onTimePaymentRate) * 0.3);
  // Broken promises penalty: 15 pts each (up to 25 pts)
  riskScore += Math.min(25, brokenPromises * 12.5);
  // Dispute penalty: up to 10 pts
  riskScore += Math.min(10, disputeCount * 5);

  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

  let riskBand = RISK_BANDS.LOW;
  if (riskScore > 75) riskBand = RISK_BANDS.CRITICAL;
  else if (riskScore > 50) riskBand = RISK_BANDS.HIGH;
  else if (riskScore > 25) riskBand = RISK_BANDS.MEDIUM;

  const totalInvoiced = invoices.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0);
  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return {
    riskScore,
    riskBand,
    paymentDelayAvgDays: avgDelayDays,
    onTimePaymentRate,
    promiseFulfillmentRate,
    disputeFrequencyRate,
    totalInvoiced: totalInvoiced.toFixed(2),
    totalCollected: totalCollected.toFixed(2),
    outstandingBalance: Number(outstandingBalance).toFixed(2),
    currency
  };
}
