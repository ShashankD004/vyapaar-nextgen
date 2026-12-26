/**
 * Exact BigInt paise arithmetic and chronological ledger builder
 * for an individual customer within a single shop (organization).
 */

export function toPaise(val) {
  const str = String(val ?? '0').trim();
  const neg = str.startsWith('-');
  const abs = neg ? str.slice(1) : str;
  const [whole = '0', frac = ''] = abs.split('.');
  const cleanWhole = whole.replace(/[^0-9]/g, '') || '0';
  const cleanFrac = (frac.replace(/[^0-9]/g, '') + '00').slice(0, 2);
  const p = BigInt(cleanWhole) * 100n + BigInt(cleanFrac);
  return neg ? -p : p;
}

export function formatPaiseINR(paise) {
  const neg = paise < 0n;
  const abs = neg ? -paise : paise;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}₹${Number(whole).toLocaleString('en-IN')}.${frac}`;
}

const EXCLUDED_INVOICE_STATUSES = new Set(['draft', 'voided', 'void', 'cancelled']);
const EXCLUDED_PAYMENT_STATUSES = new Set(['failed', 'voided', 'void', 'cancelled', 'reversed']);
const EXCLUDED_CREDIT_NOTE_STATUSES = new Set(['draft', 'voided', 'void', 'cancelled']);

export function buildCustomerLedger({
  customerId,
  organizationId,
  invoices = [],
  payments = [],
  creditNotes = []
}) {
  const entries = [];
  const seenIds = new Set();

  for (const inv of invoices) {
    if (String(inv.customer_id) !== String(customerId)) continue;
    if (organizationId && inv.organization_id && String(inv.organization_id) !== String(organizationId)) continue;
    const st = String(inv.status || '').toLowerCase();
    if (EXCLUDED_INVOICE_STATUSES.has(st)) continue;
    const key = `inv-${inv.id}`;
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    entries.push({
      id: key,
      date: inv.issue_date || inv.created_at || '',
      type: 'Invoice',
      reference: inv.invoice_number || String(inv.id || '').slice(0, 8),
      description: `Invoice (${inv.status})`,
      debitPaise: toPaise(inv.grand_total ?? inv.total_amount ?? 0),
      creditPaise: 0n,
      allocatedPaise: 0n,
      unallocatedPaise: 0n
    });
  }

  for (const pay of payments) {
    if (String(pay.customer_id) !== String(customerId)) continue;
    if (organizationId && pay.organization_id && String(pay.organization_id) !== String(organizationId)) continue;
    const st = String(pay.status || pay.payment_status || '').toLowerCase();
    if (EXCLUDED_PAYMENT_STATUSES.has(st)) continue;
    const key = `pay-${pay.id}`;
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    const amountPaise = toPaise(pay.amount ?? 0);
    const allocatedPaise =
      pay.allocated_amount !== undefined && pay.allocated_amount !== null
        ? toPaise(pay.allocated_amount)
        : 0n;
    const unallocatedPaise =
      pay.unallocated_amount !== undefined && pay.unallocated_amount !== null
        ? toPaise(pay.unallocated_amount)
        : amountPaise - allocatedPaise > 0n
          ? amountPaise - allocatedPaise
          : 0n;

    let allocNote = '';
    if (allocatedPaise > 0n && unallocatedPaise > 0n) {
      allocNote = ` · ${formatPaiseINR(allocatedPaise)} allocated, ${formatPaiseINR(unallocatedPaise)} unallocated`;
    } else if (allocatedPaise > 0n && unallocatedPaise === 0n) {
      allocNote = ' · Fully allocated';
    } else if (amountPaise > 0n) {
      allocNote = ' · Unallocated';
    }

    entries.push({
      id: key,
      date: pay.payment_date || pay.created_at || '',
      type: 'Payment',
      reference: pay.payment_number || pay.reference_number || String(pay.id || '').slice(0, 8),
      description: `Payment (${pay.payment_method || 'received'}${allocNote})`,
      debitPaise: 0n,
      creditPaise: amountPaise,
      allocatedPaise,
      unallocatedPaise
    });
  }

  for (const cn of creditNotes) {
    if (String(cn.customer_id) !== String(customerId)) continue;
    if (organizationId && cn.organization_id && String(cn.organization_id) !== String(organizationId)) continue;
    const st = String(cn.status || '').toLowerCase();
    if (EXCLUDED_CREDIT_NOTE_STATUSES.has(st)) continue;
    const key = `cn-${cn.id}`;
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    entries.push({
      id: key,
      date: cn.issue_date || cn.created_at || '',
      type: 'Credit Note',
      reference: cn.credit_note_number || String(cn.id || '').slice(0, 8),
      description: `Credit Note (${cn.status})`,
      debitPaise: 0n,
      creditPaise: toPaise(cn.total_amount ?? cn.grand_total ?? 0),
      allocatedPaise: 0n,
      unallocatedPaise: 0n
    });
  }

  entries.sort((a, b) => new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime());

  let running = 0n;
  let totalBilledPaise = 0n;
  let totalPaidPaise = 0n;
  let totalAllocatedPaise = 0n;
  let totalUnallocatedPaise = 0n;

  const withBalance = entries.map((entry) => {
    totalBilledPaise += entry.debitPaise;
    totalPaidPaise += entry.creditPaise;
    totalAllocatedPaise += entry.allocatedPaise;
    totalUnallocatedPaise += entry.unallocatedPaise;
    running += entry.debitPaise - entry.creditPaise;
    return { ...entry, balancePaise: running };
  });

  return {
    entries: withBalance,
    totalBilledPaise,
    totalPaidPaise,
    totalAllocatedPaise,
    totalUnallocatedPaise,
    balancePaise: totalBilledPaise - totalPaidPaise
  };
}
