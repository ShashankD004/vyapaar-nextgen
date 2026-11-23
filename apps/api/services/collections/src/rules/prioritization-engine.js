import { PRIORITIES } from '../constants/collections.constants.js';

export class PrioritizationEngine {
  /**
   * Transparent, deterministic explainable scoring algorithm (0 to 100)
   * Evaluates recovery urgency without arbitrary AI or black-box predictions.
   */
  static calculatePriority(inputs = {}) {
    const {
      daysOverdue = 0,
      outstandingAmount = '0',
      brokenPromisesCount = 0,
      paymentHistoryScore = 5,
      daysSinceLastActivity = 0,
      activeDisputesCount = 0
    } = inputs;

    const amountNum = parseFloat(outstandingAmount) || 0;
    const factors = [];
    let totalScore = 0;

    // 1. Days Overdue Contribution (0 to 25 points)
    let overduePoints = 0;
    let overdueReason = '';
    if (daysOverdue > 90) {
      overduePoints = 25;
      overdueReason = `Overdue by ${daysOverdue} days (severe delinquency >90d)`;
    } else if (daysOverdue > 60) {
      overduePoints = 20;
      overdueReason = `Overdue by ${daysOverdue} days (61–90d bucket)`;
    } else if (daysOverdue > 30) {
      overduePoints = 15;
      overdueReason = `Overdue by ${daysOverdue} days (31–60d bucket)`;
    } else if (daysOverdue > 0) {
      overduePoints = 10;
      overdueReason = `Overdue by ${daysOverdue} days (1–30d bucket)`;
    } else {
      overduePoints = 0;
      overdueReason = 'Invoice not yet overdue';
    }
    factors.push({ name: 'days_overdue', points: overduePoints, maxPoints: 25, explanation: overdueReason });
    totalScore += overduePoints;

    // 2. Outstanding Amount Contribution (0 to 20 points)
    let amountPoints = 0;
    let amountReason = '';
    if (amountNum >= 500000) {
      amountPoints = 20;
      amountReason = 'High financial exposure (>= ₹5,00,000)';
    } else if (amountNum >= 200000) {
      amountPoints = 15;
      amountReason = 'Moderate-high financial exposure (₹2,00,000–₹4,99,999)';
    } else if (amountNum >= 50000) {
      amountPoints = 10;
      amountReason = 'Standard financial exposure (₹50,000–₹1,99,999)';
    } else if (amountNum >= 10000) {
      amountPoints = 5;
      amountReason = 'Low financial exposure (₹10,000–₹49,999)';
    } else {
      amountPoints = 2;
      amountReason = 'Minimal financial exposure (< ₹10,000)';
    }
    factors.push({ name: 'outstanding_amount', points: amountPoints, maxPoints: 20, explanation: amountReason });
    totalScore += amountPoints;

    // 3. Broken Promises Contribution (0 to 20 points)
    let promisePoints = 0;
    let promiseReason = '';
    if (brokenPromisesCount >= 2) {
      promisePoints = 20;
      promiseReason = `${brokenPromisesCount} past payment promises breached (chronic default risk)`;
    } else if (brokenPromisesCount === 1) {
      promisePoints = 12;
      promiseReason = '1 payment promise breached';
    } else {
      promisePoints = 0;
      promiseReason = 'No broken payment promises on record';
    }
    factors.push({ name: 'broken_promises', points: promisePoints, maxPoints: 20, explanation: promiseReason });
    totalScore += promisePoints;

    // 4. Payment History Reliability (0 to 15 points)
    const historyPoints = Math.min(15, Math.max(0, parseInt(paymentHistoryScore, 10) || 5));
    factors.push({
      name: 'payment_history',
      points: historyPoints,
      maxPoints: 15,
      explanation: `Historical payment behavior assessment score (${historyPoints}/15)`
    });
    totalScore += historyPoints;

    // 5. Time Since Last Collection Activity (0 to 10 points)
    let activityPoints = 0;
    let activityReason = '';
    if (daysSinceLastActivity > 14) {
      activityPoints = 10;
      activityReason = `No recovery contact in ${daysSinceLastActivity} days (>14d inactive)`;
    } else if (daysSinceLastActivity >= 7) {
      activityPoints = 5;
      activityReason = `No recovery contact in ${daysSinceLastActivity} days (7–14d inactive)`;
    } else {
      activityPoints = 0;
      activityReason = 'Active recovery interaction within past 7 days';
    }
    factors.push({ name: 'last_activity_recency', points: activityPoints, maxPoints: 10, explanation: activityReason });
    totalScore += activityPoints;

    // 6. Active Dispute Modifier (0 to 10 points)
    let disputePoints = 0;
    let disputeReason = '';
    if (activeDisputesCount > 0) {
      disputePoints = 10;
      disputeReason = `${activeDisputesCount} active billing dispute(s) under review; requires dispute resolution intervention`;
    } else {
      disputePoints = 0;
      disputeReason = 'No active invoice disputes';
    }
    factors.push({ name: 'active_disputes', points: disputePoints, maxPoints: 10, explanation: disputeReason });
    totalScore += disputePoints;

    // Clamp score to 100 max
    const finalScore = Math.min(100, Math.max(0, totalScore));

    // Determine Priority Band
    let band = PRIORITIES.LOW;
    if (finalScore >= 75) {
      band = PRIORITIES.CRITICAL;
    } else if (finalScore >= 50) {
      band = PRIORITIES.HIGH;
    } else if (finalScore >= 25) {
      band = PRIORITIES.MEDIUM;
    }

    // Build synthesized human-readable explanation
    const significantFactors = factors.filter((f) => f.points > 5).map((f) => f.explanation);
    const explanation =
      significantFactors.length > 0
        ? `${band.toUpperCase()} priority assigned (${finalScore}/100) due to: ${significantFactors.join('; ')}.`
        : `${band.toUpperCase()} priority assigned (${finalScore}/100) based on standard recovery metrics.`;

    return {
      score: finalScore,
      priority: band,
      factors,
      explanation,
      rulesetVersion: '1.0.0',
      calculatedAt: new Date().toISOString()
    };
  }
}
