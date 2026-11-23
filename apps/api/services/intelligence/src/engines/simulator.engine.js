import { DEFAULT_CURRENCY } from '../constants/intelligence.constants.js';

/**
 * What-If Cash Flow Scenario Simulator
 * Allows financial operators to simulate collection adjustments, payment delays,
 * and promise fulfillment without mutating any actual database records.
 */
export function simulateCashRecoveryScenario({
  baselineForecast,
  collectionRateAdjustmentPercent = 0, // e.g. +10% or -5%
  delayShiftDays = 0,                  // e.g. +15 days delay
  promiseFulfillmentRate = 0.85,       // e.g. 0.85
  currency = DEFAULT_CURRENCY
}) {
  const baseExpected = Number(baselineForecast.expectedForecast || baselineForecast.expected_forecast || 0);
  const basePromised = Number(baselineForecast.promisedAmount || baselineForecast.promised_amount || 0);

  // 1. Adjustment on base expected collections
  const collectionMultiplier = 1 + (Number(collectionRateAdjustmentPercent) / 100);
  let simulatedExpected = baseExpected * collectionMultiplier;

  // 2. Penalty for payment delay shifts
  if (delayShiftDays > 0) {
    const delayDiscount = Math.min(0.3, (delayShiftDays / 90) * 0.3);
    simulatedExpected = simulatedExpected * (1 - delayDiscount);
  }

  // 3. Simulated realization from pending promises
  const simulatedPromiseRealization = basePromised * Math.max(0, Math.min(1, promiseFulfillmentRate));

  const totalProjectedRecovery = simulatedExpected + simulatedPromiseRealization;
  const deltaFromBaseline = totalProjectedRecovery - baseExpected;

  return {
    scenarioParameters: {
      collectionRateAdjustmentPercent,
      delayShiftDays,
      promiseFulfillmentRate
    },
    currency,
    baselineExpected: baseExpected.toFixed(2),
    simulatedExpectedRecovery: simulatedExpected.toFixed(2),
    simulatedPromiseRecovery: simulatedPromiseRealization.toFixed(2),
    totalProjectedRecovery: totalProjectedRecovery.toFixed(2),
    netDeltaAmount: deltaFromBaseline.toFixed(2),
    liquidityImpact: deltaFromBaseline >= 0 ? 'POSITIVE' : 'NEGATIVE',
    notes: 'Simulation executed purely in memory without mutating invoice, payment or ledger records.'
  };
}
