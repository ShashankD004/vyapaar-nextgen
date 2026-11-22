import { ConfidenceScorer } from './confidence-scorer.js';
import {
  MATCH_THRESHOLDS,
  MATCH_RULES
} from '../constants/reconciliation.constants.js';

export class MatchingEngine {
  /**
   * Evaluates a single bank transaction against a list of payment candidates.
   * Returns sorted scored candidates with top match recommendations.
   */
  static evaluateTransaction(bankTx, paymentCandidates, options = {}) {
    const scoredCandidates = [];

    for (const payment of paymentCandidates) {
      const evaluation = ConfidenceScorer.scoreCandidate(bankTx, payment, options);

      if (evaluation.confidenceScore >= (options.minScore || MATCH_THRESHOLDS.SUGGESTION)) {
        scoredCandidates.push({
          payment,
          confidenceScore: evaluation.confidenceScore,
          ruleApplied: evaluation.ruleApplied,
          matchReason: evaluation.matchReason,
          scoringBreakdown: evaluation.scoringBreakdown,
          isMandatorySatisfied: evaluation.isMandatorySatisfied
        });
      }
    }

    // Sort descending by confidence score, then ascending by date difference
    scoredCandidates.sort((a, b) => {
      if (b.confidenceScore !== a.confidenceScore) {
        return b.confidenceScore - a.confidenceScore;
      }
      return 0;
    });

    const topCandidate = scoredCandidates[0] || null;
    let autoMatchEligible = false;

    // Auto-match requires >= 95 score, mandatory conditions met, and no tie with 2nd candidate
    if (
      topCandidate &&
      topCandidate.confidenceScore >= MATCH_THRESHOLDS.AUTO_MATCH &&
      topCandidate.isMandatorySatisfied
    ) {
      const secondCandidate = scoredCandidates[1] || null;
      if (!secondCandidate || secondCandidate.confidenceScore < topCandidate.confidenceScore) {
        autoMatchEligible = true;
      }
    }

    return {
      bankTransactionId: bankTx.id,
      candidates: scoredCandidates,
      topCandidate,
      autoMatchEligible
    };
  }

  /**
   * Runs batch matching across multiple bank transactions and candidate payments.
   * Ensures that a single payment is not auto-matched to multiple bank transactions.
   */
  static runBatchMatching(bankTransactions, payments, options = {}) {
    const matchedPaymentIds = new Set();
    const results = [];
    const autoMatches = [];
    const reviewRequired = [];
    const unmatchedTransactions = [];

    // Prioritize credit transactions (receivables payments)
    const sortedTxs = [...bankTransactions].sort((a, b) => {
      if (a.transaction_type === 'credit' && b.transaction_type !== 'credit') return -1;
      if (b.transaction_type === 'credit' && a.transaction_type !== 'credit') return 1;
      return new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime();
    });

    for (const tx of sortedTxs) {
      // Filter out payments already claimed by auto-matches in this batch
      const eligiblePayments = payments.filter((p) => !matchedPaymentIds.has(p.id));
      const evalResult = this.evaluateTransaction(tx, eligiblePayments, options);

      results.push(evalResult);

      if (evalResult.autoMatchEligible && evalResult.topCandidate) {
        const top = evalResult.topCandidate;
        matchedPaymentIds.add(top.payment.id);

        autoMatches.push({
          bankTransaction: tx,
          payment: top.payment,
          confidenceScore: top.confidenceScore,
          ruleApplied: top.ruleApplied,
          matchReason: top.matchReason,
          scoringBreakdown: top.scoringBreakdown,
          matchStatus: options.autoConfirm ? 'confirmed' : 'suggested'
        });
      } else if (evalResult.candidates.length > 0) {
        reviewRequired.push({
          bankTransaction: tx,
          candidates: evalResult.candidates
        });
      } else {
        unmatchedTransactions.push(tx);
      }
    }

    return {
      results,
      autoMatches,
      reviewRequired,
      unmatchedTransactions,
      matchedPaymentIds: Array.from(matchedPaymentIds)
    };
  }
}
