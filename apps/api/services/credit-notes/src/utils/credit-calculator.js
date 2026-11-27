import {
  addDecimal,
  subDecimal,
  mulDecimal,
  divDecimal,
  compareDecimal,
  roundHalfUp
} from '@vyapaar/shared';
import { getCurrencyScale, SUPPLY_TYPES } from '../constants/credit-note.constants.js';

/**
 * Exact fixed-point BigInt calculator for Credit Note lines and GST tax breakdown.
 * Never uses IEEE-754 floating-point arithmetic.
 */
export function calculateCreditNoteTotals({
  lines = [],
  currency = 'INR',
  supplyType = SUPPLY_TYPES.INTRA_STATE,
  isTaxInclusive = false
}) {
  const scale = getCurrencyScale(currency);
  let subtotal = '0';
  let discountTotal = '0';
  let taxableAmountTotal = '0';
  let taxAmountTotal = '0';
  let grandTotal = '0';

  const rateBuckets = new Map();
  const computedLines = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const qty = String(line.quantity);
    const unitPrice = String(line.unitPrice);
    const discount = line.discount ? String(line.discount) : '0';
    const taxRate = line.taxRate !== undefined && line.taxRate !== null ? String(line.taxRate) : '0';

    if (compareDecimal(qty, '0') <= 0) {
      throw new Error(`Line ${idx + 1}: quantity must be greater than zero`);
    }
    if (compareDecimal(unitPrice, '0') < 0) {
      throw new Error(`Line ${idx + 1}: unitPrice cannot be negative`);
    }
    if (compareDecimal(discount, '0') < 0) {
      throw new Error(`Line ${idx + 1}: discount cannot be negative`);
    }

    const grossAmount = roundHalfUp(mulDecimal(qty, unitPrice), scale);
    if (compareDecimal(discount, grossAmount) > 0) {
      throw new Error(`Line ${idx + 1}: discount (${discount}) cannot exceed line gross (${grossAmount})`);
    }

    const netAfterDiscount = subDecimal(grossAmount, discount);

    let lineTaxable;
    let lineTax;
    let lineTotal;
    let lineSubtotal;

    if (isTaxInclusive && compareDecimal(taxRate, '0') > 0) {
      // Tax is already embedded in netAfterDiscount:
      // taxable = net / (1 + rate/100) = (net * 100) / (100 + rate)
      const numerator = mulDecimal(netAfterDiscount, '100');
      const denominator = addDecimal('100', taxRate);
      lineTaxable = roundHalfUp(divDecimal(numerator, denominator, scale + 4), scale);
      lineTax = roundHalfUp(subDecimal(netAfterDiscount, lineTaxable), scale);
      lineSubtotal = roundHalfUp(grossAmount, scale);
      lineTotal = roundHalfUp(netAfterDiscount, scale);
    } else {
      lineTaxable = roundHalfUp(netAfterDiscount, scale);
      const rawTax = divDecimal(mulDecimal(lineTaxable, taxRate), '100', scale + 4);
      lineTax = roundHalfUp(rawTax, scale);
      lineSubtotal = roundHalfUp(grossAmount, scale);
      lineTotal = roundHalfUp(addDecimal(lineTaxable, lineTax), scale);
    }

    subtotal = addDecimal(subtotal, lineSubtotal);
    discountTotal = addDecimal(discountTotal, discount);
    taxableAmountTotal = addDecimal(taxableAmountTotal, lineTaxable);
    taxAmountTotal = addDecimal(taxAmountTotal, lineTax);
    grandTotal = addDecimal(grandTotal, lineTotal);

    const rateKey = roundHalfUp(taxRate, 2);
    if (compareDecimal(rateKey, '0') > 0) {
      const bucket = rateBuckets.get(rateKey) || { taxable: '0', tax: '0' };
      bucket.taxable = addDecimal(bucket.taxable, lineTaxable);
      bucket.tax = addDecimal(bucket.tax, lineTax);
      rateBuckets.set(rateKey, bucket);
    }

    computedLines.push({
      ...line,
      lineNumber: idx + 1,
      quantity: roundHalfUp(qty, 4),
      unitPrice: roundHalfUp(unitPrice, 4),
      discount: roundHalfUp(discount, scale),
      taxRateSnapshot: rateKey,
      taxableAmount: lineTaxable,
      taxAmount: lineTax,
      lineSubtotal,
      lineTotal
    });
  }

  // Build GST component snapshots respecting supplyType
  const taxSnapshots = [];
  for (const [rateKey, bucket] of rateBuckets.entries()) {
    const taxableRounded = roundHalfUp(bucket.taxable, scale);
    const totalTaxRounded = roundHalfUp(bucket.tax, scale);

    if (supplyType === SUPPLY_TYPES.INTRA_STATE) {
      const halfRate = roundHalfUp(divDecimal(rateKey, '2', 4), 2);
      const cgst = roundHalfUp(divDecimal(totalTaxRounded, '2', scale + 2), scale);
      const sgst = roundHalfUp(subDecimal(totalTaxRounded, cgst), scale);
      taxSnapshots.push({
        tax_component: 'CGST',
        tax_rate: halfRate,
        taxable_amount: taxableRounded,
        tax_amount: cgst
      });
      taxSnapshots.push({
        tax_component: 'SGST',
        tax_rate: halfRate,
        taxable_amount: taxableRounded,
        tax_amount: sgst
      });
    } else if (supplyType === SUPPLY_TYPES.INTER_STATE) {
      taxSnapshots.push({
        tax_component: 'IGST',
        tax_rate: rateKey,
        taxable_amount: taxableRounded,
        tax_amount: totalTaxRounded
      });
    } else {
      taxSnapshots.push({
        tax_component: 'TAX',
        tax_rate: rateKey,
        taxable_amount: taxableRounded,
        tax_amount: totalTaxRounded
      });
    }
  }

  return {
    currency: String(currency).toUpperCase(),
    scale,
    subtotal: roundHalfUp(subtotal, scale),
    discountAmount: roundHalfUp(discountTotal, scale),
    taxableAmount: roundHalfUp(taxableAmountTotal, scale),
    taxAmount: roundHalfUp(taxAmountTotal, scale),
    totalAmount: roundHalfUp(grandTotal, scale),
    lines: computedLines,
    taxSnapshots
  };
}
