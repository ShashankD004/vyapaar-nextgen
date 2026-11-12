import {
  BadRequestError,
  addDecimal,
  subDecimal,
  mulDecimal,
  divDecimal,
  pctOf,
  roundHalfUp,
  compareDecimal,
  formatMoney,
  getCurrencyPrecision
} from '@vyapaar/shared';
import { DISCOUNT_TYPES, SUPPLY_TYPES } from '../constants/invoice.constants.js';

/**
 * Computes exact fixed-point financial totals at line and invoice level.
 * Uses currency-aware minor-unit scale (e.g. JPY=0, INR/USD=2, KWD=3)
 * and HALF_UP rounding.
 */
export function calculateInvoiceTotals({
  lines,
  currency = 'INR',
  discountType = DISCOUNT_TYPES.NONE,
  discountValue = '0',
  supplyType = SUPPLY_TYPES.INTRA_STATE,
  roundOff = '0'
}) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new BadRequestError('Invoice must contain at least one line item');
  }

  const precision = getCurrencyPrecision(currency);
  const zeroMoney = formatMoney('0', precision);

  let rawSubtotal = '0';
  let lineDiscountSum = '0';
  let rawTaxableBeforeHeader = '0';

  const computedLines = lines.map((line, index) => {
    const lineNum = index + 1;
    const gross = mulDecimal(line.quantity, line.unitPrice);

    let lineDiscRaw = '0';
    const lDiscType = line.discountType || DISCOUNT_TYPES.NONE;
    const lDiscVal = line.discountValue || '0';

    if (lDiscType === DISCOUNT_TYPES.PERCENTAGE) {
      if (compareDecimal(lDiscVal, '100') > 0 || compareDecimal(lDiscVal, '0') < 0) {
        throw new BadRequestError(`Line ${lineNum} percentage discount must be between 0 and 100`);
      }
      lineDiscRaw = pctOf(gross, lDiscVal);
    } else if (lDiscType === DISCOUNT_TYPES.FIXED) {
      if (compareDecimal(lDiscVal, gross) > 0 || compareDecimal(lDiscVal, '0') < 0) {
        throw new BadRequestError(`Line ${lineNum} fixed discount cannot exceed line gross amount`);
      }
      lineDiscRaw = lDiscVal;
    }

    const lineDiscRounded = roundHalfUp(lineDiscRaw, precision);
    const grossRounded = roundHalfUp(gross, precision);
    const netLineTaxableExact = subDecimal(gross, lineDiscRaw);
    const lineTaxableRounded = roundHalfUp(netLineTaxableExact, precision);

    rawSubtotal = addDecimal(rawSubtotal, grossRounded);
    lineDiscountSum = addDecimal(lineDiscountSum, lineDiscRounded);
    rawTaxableBeforeHeader = addDecimal(rawTaxableBeforeHeader, netLineTaxableExact);

    return {
      lineNumber: lineNum,
      original: line,
      grossRounded,
      lineDiscRounded,
      netLineTaxableExact,
      lineTaxableRounded,
      taxRate: supplyType === SUPPLY_TYPES.EXPORT ? '0.00' : formatMoney(line.taxRate || '0', 2)
    };
  });

  // Header-level discount applied after line discounts, allocated proportionally across lines
  let headerDiscount = zeroMoney;
  if (discountType === DISCOUNT_TYPES.PERCENTAGE) {
    if (compareDecimal(discountValue, '100') > 0 || compareDecimal(discountValue, '0') < 0) {
      throw new BadRequestError('Invoice discount percentage must be between 0 and 100');
    }
    headerDiscount = roundHalfUp(pctOf(rawTaxableBeforeHeader, discountValue), precision);
  } else if (discountType === DISCOUNT_TYPES.FIXED) {
    if (
      compareDecimal(discountValue, rawTaxableBeforeHeader) > 0 ||
      compareDecimal(discountValue, '0') < 0
    ) {
      throw new BadRequestError('Invoice discount cannot exceed taxable subtotal');
    }
    headerDiscount = formatMoney(discountValue, precision);
  }

  let totalTaxable = zeroMoney;
  let totalTax = zeroMoney;
  const taxBuckets = new Map();

  const finalizedLines = computedLines.map((item, idx) => {
    let adjustedTaxable = item.lineTaxableRounded;

    if (compareDecimal(headerDiscount, '0') > 0 && compareDecimal(rawTaxableBeforeHeader, '0') > 0) {
      const ratio = divDecimal(item.netLineTaxableExact, rawTaxableBeforeHeader, 8);
      const allocatedDisc = roundHalfUp(mulDecimal(headerDiscount, ratio), precision);
      const candidate = subDecimal(item.lineTaxableRounded, allocatedDisc);
      adjustedTaxable =
        compareDecimal(candidate, '0') < 0 ? zeroMoney : formatMoney(candidate, precision);
    }

    const exactLineTax = pctOf(adjustedTaxable, item.taxRate);
    const lineTax = roundHalfUp(exactLineTax, precision);
    const lineTotal = formatMoney(addDecimal(adjustedTaxable, lineTax), precision);

    totalTaxable = addDecimal(totalTaxable, adjustedTaxable);
    totalTax = addDecimal(totalTax, lineTax);

    if (compareDecimal(item.taxRate, '0') > 0 || supplyType === SUPPLY_TYPES.EXPORT) {
      const rateKey = item.taxRate;
      const prev = taxBuckets.get(rateKey) || { taxable: zeroMoney, tax: zeroMoney };
      taxBuckets.set(rateKey, {
        taxable: formatMoney(addDecimal(prev.taxable, adjustedTaxable), precision),
        tax: formatMoney(addDecimal(prev.tax, lineTax), precision)
      });
    }

    void idx;

    return {
      line_number: item.lineNumber,
      product_id: item.original.productId || null,
      sku_snapshot: item.original.sku || null,
      name_snapshot: item.original.name,
      description_snapshot: item.original.description || null,
      hsn_sac_snapshot: item.original.hsnSacCode || null,
      unit_code_snapshot: item.original.unitCode || null,
      quantity: roundHalfUp(item.original.quantity, 4),
      unit_price: roundHalfUp(item.original.unitPrice, 4),
      discount_type: item.original.discountType || DISCOUNT_TYPES.NONE,
      discount_value: formatMoney(item.original.discountValue || '0', 2),
      discount_amount: item.lineDiscRounded,
      taxable_amount: formatMoney(adjustedTaxable, precision),
      tax_rate: item.taxRate,
      tax_amount: lineTax,
      line_total: lineTotal,
      product_snapshot: item.original.productSnapshot || null
    };
  });

  // Build GST tax component snapshots
  const taxSnapshots = [];
  for (const [rate, bucket] of taxBuckets.entries()) {
    if (supplyType === SUPPLY_TYPES.INTRA_STATE && compareDecimal(rate, '0') > 0) {
      const halfRate = formatMoney(divDecimal(rate, '2', 2), 2);
      const cgstAmount = roundHalfUp(divDecimal(bucket.tax, '2', precision + 2), precision);
      const sgstAmount = formatMoney(subDecimal(bucket.tax, cgstAmount), precision);
      taxSnapshots.push(
        {
          tax_component: 'CGST',
          tax_rate: halfRate,
          taxable_amount: bucket.taxable,
          tax_amount: cgstAmount
        },
        {
          tax_component: 'SGST',
          tax_rate: halfRate,
          taxable_amount: bucket.taxable,
          tax_amount: sgstAmount
        }
      );
    } else if (supplyType === SUPPLY_TYPES.INTER_STATE && compareDecimal(rate, '0') > 0) {
      taxSnapshots.push({
        tax_component: 'IGST',
        tax_rate: rate,
        taxable_amount: bucket.taxable,
        tax_amount: bucket.tax
      });
    } else {
      taxSnapshots.push({
        tax_component: 'ZERO_RATED',
        tax_rate: '0.00',
        taxable_amount: bucket.taxable,
        tax_amount: zeroMoney
      });
    }
  }

  const subtotal = formatMoney(rawSubtotal, precision);
  const discountTotal = formatMoney(addDecimal(lineDiscountSum, headerDiscount), precision);
  const taxableAmount = formatMoney(totalTaxable, precision);
  const taxTotal = formatMoney(totalTax, precision);
  const normalizedRoundOff = formatMoney(roundOff || '0', precision);
  const grandTotal = formatMoney(
    addDecimal(addDecimal(taxableAmount, taxTotal), normalizedRoundOff),
    precision
  );

  if (compareDecimal(grandTotal, '0') < 0) {
    throw new BadRequestError('Invoice grand total cannot be negative');
  }

  return {
    precision,
    lines: finalizedLines,
    taxSnapshots,
    subtotal,
    discountTotal,
    taxableAmount,
    taxTotal,
    roundOff: normalizedRoundOff,
    grandTotal
  };
}
