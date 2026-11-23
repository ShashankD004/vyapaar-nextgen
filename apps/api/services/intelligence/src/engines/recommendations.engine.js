import { RECOMMENDATION_TYPES } from '../constants/intelligence.constants.js';

/**
 * Actionable Intelligence Recommendation Engine
 * Analyzes risk assessments and debtor profiles to produce concrete, high-leverage recovery actions.
 */
export function generateRecommendations({
  invoice,
  riskAssessment,
  customerName = 'Valued Customer'
}) {
  const recommendations = [];
  const riskScore = riskAssessment.riskScore || riskAssessment.risk_score || 0;
  const factors = riskAssessment.factorScores || riskAssessment.factor_scores || {};
  const brokenCount = factors.broken_promises?.broken_count || 0;
  const daysOverdue = factors.days_overdue?.actual_days || 0;
  const balance = Number(invoice.balance_due || invoice.amount_outstanding || 0);

  // Rule 1: Broken Promises Escalation
  if (brokenCount >= 1) {
    recommendations.push({
      target_type: 'invoice',
      target_id: invoice.id,
      title: `Broken Promise Follow-up: ${customerName}`,
      recommendation_type: RECOMMENDATION_TYPES.FOLLOW_UP_PROMISE,
      priority: 'critical',
      rationale: `Customer has ${brokenCount} unfulfilled payment commitments on invoice ${invoice.invoice_number || invoice.id}. Immediate direct intervention required.`,
      suggested_action: `Contact ${customerName} finance director to obtain updated RTGS payment confirmation or escalate to legal notice.`
    });
  }

  // Rule 2: Critical Risk Overdue (> 60 days)
  if (riskScore >= 75 && daysOverdue > 60) {
    recommendations.push({
      target_type: 'invoice',
      target_id: invoice.id,
      title: `Issue Formal Demand Letter: ${customerName}`,
      recommendation_type: RECOMMENDATION_TYPES.SEND_DEMAND_LETTER,
      priority: 'critical',
      rationale: `Invoice ${invoice.invoice_number || invoice.id} has reached critical risk score (${riskScore}/100) with ${daysOverdue} days overdue.`,
      suggested_action: `Generate and dispatch formal Section 138 / commercial demand letter to ${customerName} with 7-day cure period.`
    });
  }

  // Rule 3: High Exposure with Moderate Delinquency -> Structured Payment Plan
  if (balance >= 50000 && daysOverdue > 30 && brokenCount === 0) {
    recommendations.push({
      target_type: 'invoice',
      target_id: invoice.id,
      title: `Offer Structured Bi-Weekly Payment Plan: ${customerName}`,
      recommendation_type: RECOMMENDATION_TYPES.OFFER_PAYMENT_PLAN,
      priority: 'high',
      rationale: `High balance of ₹${balance.toLocaleString('en-IN')} with 30+ days overdue, but customer has no broken promises history.`,
      suggested_action: `Propose structured 3-part installment schedule over 45 days to secure cash flow while preserving client relationship.`
    });
  }

  // Rule 4: Moderate Risk Aging Reminder
  if (riskScore >= 40 && recommendations.length === 0) {
    recommendations.push({
      target_type: 'invoice',
      target_id: invoice.id,
      title: `Schedule Collections Follow-Up: ${customerName}`,
      recommendation_type: RECOMMENDATION_TYPES.SCHEDULE_CALL,
      priority: 'medium',
      rationale: `Invoice overdue risk is trending upwards (${riskScore}/100).`,
      suggested_action: `Assign priority follow-up call to accounts receivables officer.`
    });
  }

  return recommendations;
}
