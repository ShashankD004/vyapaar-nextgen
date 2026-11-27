/**
 * Pure Node.js PDF 1.4 Generator for Vyapaar NextGEN Credit Notes.
 * Renders the immutable issued Credit Note snapshot (supplier, customer, original invoice ref,
 * line items, GST breakdown, and credit totals).
 */

function escapePdfText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function generateCreditNotePdfBuffer(creditNote) {
  const lines = [];
  const docTitle = creditNote.credit_note_number || creditNote.draft_reference;
  const supplierName = creditNote.supplier_snapshot?.legalName || 'Vyapaar NextGEN Tenant';
  const supplierGstin = creditNote.supplier_snapshot?.gstin;

  lines.push(`VYAPAAR NEXTGEN - CREDIT NOTE (${String(creditNote.status).toUpperCase()})`);
  lines.push(`Credit Note No: ${docTitle}   Issue Date: ${creditNote.issue_date}`);
  lines.push(`Supplier: ${supplierName}${supplierGstin ? ` (GSTIN: ${supplierGstin})` : ''}`);
  lines.push(
    `Original Invoice: ${creditNote.invoice_number_snapshot} (Date: ${creditNote.invoice_date_snapshot})`
  );
  lines.push(
    `Bill To: ${creditNote.customer_name}${creditNote.customer_gstin ? ` (GSTIN: ${creditNote.customer_gstin})` : ''}`
  );
  lines.push(
    `Supply Type: ${creditNote.supply_type}${creditNote.place_of_supply ? ` | Place: ${creditNote.place_of_supply}` : ''}`
  );
  lines.push(`Reason: ${creditNote.reason_code}${creditNote.reason_description ? ` - ${creditNote.reason_description}` : ''}`);
  lines.push('--------------------------------------------------------------------------');
  lines.push('#  Item                               Qty      Rate      Tax%   Line Total');
  lines.push('--------------------------------------------------------------------------');

  for (const item of creditNote.lines || []) {
    const label = `${item.sku_snapshot ? `[${item.sku_snapshot}] ` : ''}${item.product_name_snapshot}`
      .slice(0, 32)
      .padEnd(32, ' ');
    const qty = String(item.quantity).slice(0, 8).padStart(8, ' ');
    const rate = String(item.unit_price).slice(0, 10).padStart(10, ' ');
    const tax = `${item.tax_rate_snapshot}%`.padStart(6, ' ');
    const total = String(item.line_total).padStart(12, ' ');
    lines.push(`${String(item.line_number).padEnd(2, ' ')} ${label} ${qty} ${rate} ${tax} ${total}`);
  }

  lines.push('--------------------------------------------------------------------------');
  lines.push(`Subtotal:         ${creditNote.currency} ${creditNote.subtotal}`);
  lines.push(`Discount Amount:  ${creditNote.currency} ${creditNote.discount_amount}`);
  lines.push(`Taxable Value:    ${creditNote.currency} ${creditNote.taxable_amount}`);
  lines.push(`Tax Amount:       ${creditNote.currency} ${creditNote.tax_amount}`);
  if (creditNote.taxSnapshots && creditNote.taxSnapshots.length > 0) {
    for (const snap of creditNote.taxSnapshots) {
      lines.push(`  - ${snap.tax_component} (${snap.tax_rate}%): ${creditNote.currency} ${snap.tax_amount}`);
    }
  }
  lines.push(`Total Credit:     ${creditNote.currency} ${creditNote.total_amount}`);
  lines.push(`Applied Amount:   ${creditNote.currency} ${creditNote.applied_amount}`);
  lines.push(`Remaining Credit: ${creditNote.currency} ${creditNote.remaining_credit_amount}`);

  let y = 760;
  const textOps = ['BT', '/F1 10 Tf'];
  for (const line of lines) {
    if (y < 50) break;
    textOps.push(`1 0 0 1 40 ${y} Tm (${escapePdfText(line)}) Tj`);
    y -= 15;
  }
  textOps.push('ET');
  const streamContent = textOps.join('\n');

  const objects = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n'
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  );
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n');

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
