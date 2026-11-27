export function toPaise(amount) {
  const str = String(amount ?? '0').trim();
  if (!/^-?\d+(\.\d+)?$/.test(str)) {
    throw new Error(`Invalid decimal monetary value: ${str}`);
  }
  const neg = str.startsWith('-');
  const unsigned = neg ? str.slice(1) : str;
  const [intPart, fracPart = ''] = unsigned.split('.');
  const frac = (fracPart + '00').slice(0, 2);
  const bi = BigInt(`${intPart}${frac}`);
  return neg ? -bi : bi;
}

export function fromPaise(paise) {
  const bi = BigInt(paise);
  const neg = bi < 0n;
  const abs = neg ? -bi : bi;
  const intPart = abs / 100n;
  const fracPart = String(abs % 100n).padStart(2, '0');
  return `${neg ? '-' : ''}${intPart}.${fracPart}`;
}

export function calculateBillingTotals({ basePrice, discountAmount = '0.00', taxRatePercent = '18.00' }) {
  const basePaise = toPaise(basePrice);
  const discountPaise = toPaise(discountAmount);
  const taxablePaise = basePaise > discountPaise ? basePaise - discountPaise : 0n;

  // taxRatePercent scaled by 100 (e.g., 18.00 -> 1800n basis points out of 10000n)
  const rateBps = toPaise(taxRatePercent);
  const taxPaise = (taxablePaise * rateBps + 5000n) / 10000n;
  const totalPaise = taxablePaise + taxPaise;

  return {
    baseAmount: fromPaise(basePaise),
    discountAmount: fromPaise(discountPaise),
    taxAmount: fromPaise(taxPaise),
    totalAmount: fromPaise(totalPaise)
  };
}

export function calculateProrationDifference({ currentBasePrice, newBasePrice, remainingDays, totalDays }) {
  if (totalDays <= 0 || remainingDays <= 0) return '0.00';
  const curr = toPaise(currentBasePrice);
  const next = toPaise(newBasePrice);
  const diff = next - curr;
  if (diff <= 0n) return '0.00';
  const prorated = (diff * BigInt(remainingDays) + BigInt(totalDays) / 2n) / BigInt(totalDays);
  return fromPaise(prorated);
}
