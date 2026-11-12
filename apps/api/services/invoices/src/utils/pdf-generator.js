/**
 * Pure Node.js PDF 1.4 Generator for Vyapaar NextGEN Invoices.
 * Renders a valid printable PDF document containing invoice header, customer snapshot,
 * line items, GST tax breakdown, and grand total without heavyweight Chromium dependencies.
 */

function escapePdfText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function generateInvoicePdfBuffer(invoice) {
  const lines = [];
  const docTitle = invoice.invoice_number || invoice.draft_reference;
  lines.push(`VYAPAAR NEXTGEN - TAX INVOICE (${String(invoice.status).toUpperCase()})`);
  lines.push(`Document No: ${docTitle}`);
  lines.push(`Issue Date: ${invoice.issue_date}   Due Date: ${invoice.due_date}   Currency: ${invoice.currency}`);
  lines.push(`Bill To: ${invoice.customer_name}${invoice.customer_gstin ? ` (GSTIN: ${invoice.customer_gstin})` : ''}`);
  lines.push(`Supply Type: ${invoice.supply_type}${invoice.place_of_supply ? ` | Place: ${invoice.place_of_supply}` : ''}`);
  lines.push('--------------------------------------------------------------------------');
  lines.push('#  Item                               Qty      Rate      Tax%    Line Total');
  lines.push('--------------------------------------------------------------------------');

  for (const item of invoice.lines || []) {
    const label = `${item.sku_snapshot ? `[${item.sku_snapshot}] ` : ''}${item.name_snapshot}`.slice(0, 32).padEnd(32, ' ');
    const qty = String(item.quantity).slice(0, 8).padStart(8, ' ');
    const rate = String(item.unit_price).slice(0, 10).padStart(10, ' ');
    const tax = `${item.tax_rate}%`.padStart(6, ' ');
    const total = String(item.line_total).padStart(12, ' ');
    lines.push(`${String(item.line_number).padEnd(2, ' ')} ${label} ${qty} ${rate} ${tax} ${total}`);
  }

  lines.push('--------------------------------------------------------------------------');
  lines.push(`Subtotal:       ${invoice.currency} ${invoice.subtotal}`);
  lines.push(`Discount Total: ${invoice.currency} ${invoice.discount_total}`);
  lines.push(`Taxable Amount: ${invoice.currency} ${invoice.taxable_amount}`);
  lines.push(`Tax Total:      ${invoice.currency} ${invoice.tax_total}`);
  if (invoice.taxSnapshots && invoice.taxSnapshots.length > 0) {
    for (const snap of invoice.taxSnapshots) {
      lines.push(`  - ${snap.tax_component} (${snap.tax_rate}%): ${invoice.currency} ${snap.tax_amount}`);
    }
  }
  lines.push(`Grand Total:    ${invoice.currency} ${invoice.grand_total}`);
  lines.push(`Paid Amount:    ${invoice.currency} ${invoice.paid_amount}`);
  lines.push(`Balance Due:    ${invoice.currency} ${invoice.balance_due}`);

  // Build PDF content stream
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
