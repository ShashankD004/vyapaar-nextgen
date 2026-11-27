import { createHash } from 'crypto';
import { AppError } from '@vyapaar/shared';
import { ImportJob, ImportRow, sequelize } from '../models/index.js';

let customDomainImporter = null;
export function setDomainImporterForTest(fn) {
  customDomainImporter = fn;
}

const REQUIRED_FIELDS = {
  customers: ['name', 'email'],
  products: ['name', 'sku', 'price'],
  invoices: ['customerName', 'invoiceNumber', 'totalAmount']
};

export function parseCsvContent(csvText) {
  const lines = String(csvText || '').trim().split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) throw new AppError('CSV must include header and at least one data row', 400, 'EMPTY_CSV');
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return row;
  });
}

export function validateFileMeta(fileName, mimeType) {
  if (!fileName || !fileName.toLowerCase().endsWith('.csv')) {
    throw new AppError('Only .csv spreadsheets are supported', 400, 'UNSUPPORTED_FILE_TYPE');
  }
  const allowedMimes = ['text/csv', 'application/csv', 'text/plain'];
  if (mimeType && !allowedMimes.includes(mimeType.toLowerCase())) {
    throw new AppError(`Invalid MIME type: ${mimeType}`, 400, 'INVALID_MIME_TYPE');
  }
}

export async function createAndPreviewImport({ organizationId, userId, importType, fileName, mimeType, csvContent, columnMapping = {} }) {
  if (!REQUIRED_FIELDS[importType]) {
    throw new AppError(`Unsupported import type: ${importType}`, 400, 'UNSUPPORTED_IMPORT_TYPE');
  }
  validateFileMeta(fileName, mimeType);
  const rawRows = parseCsvContent(csvContent);

  return sequelize.transaction(async (transaction) => {
    const job = await ImportJob.create(
      { organizationId, createdBy: userId, importType, fileName, mimeType: mimeType || 'text/csv', status: 'VALIDATING', columnMapping, totalRows: rawRows.length },
      { transaction }
    );

    const seenKeys = new Set();
    let validCount = 0;
    let invalidCount = 0;

    for (let i = 0; i < rawRows.length; i += 1) {
      const raw = rawRows[i];
      const mapped = {};
      for (const [target, source] of Object.entries(columnMapping)) {
        mapped[target] = raw[source] ?? raw[target] ?? '';
      }
      for (const reqField of REQUIRED_FIELDS[importType]) {
        if (mapped[reqField] === undefined) mapped[reqField] = raw[reqField] ?? '';
      }

      const missing = REQUIRED_FIELDS[importType].filter((f) => !String(mapped[f] || '').trim());
      const dedupKey = createHash('sha256').update(`${organizationId}:${importType}:${JSON.stringify(mapped)}`).digest('hex');

      let status = 'VALID';
      let errorMessage = null;
      if (missing.length > 0) {
        status = 'INVALID';
        errorMessage = `Missing required fields: ${missing.join(', ')}`;
        invalidCount += 1;
      } else if (seenKeys.has(dedupKey)) {
        status = 'SKIPPED_DUPLICATE';
        errorMessage = 'Duplicate row detected in batch';
        invalidCount += 1;
      } else {
        seenKeys.add(dedupKey);
        validCount += 1;
      }

      await ImportRow.create(
        { jobId: job.id, organizationId, rowNumber: i + 1, rawPayload: raw, mappedPayload: mapped, status, errorMessage, idempotencyKey: dedupKey },
        { transaction }
      );
    }

    const nextStatus = validCount === 0 ? 'VALIDATION_FAILED' : 'READY';
    await job.update({ validRows: validCount, invalidRows: invalidCount, status: nextStatus }, { transaction });
    return job.reload({ include: [{ model: ImportRow, as: 'rows' }], transaction });
  });
}

export async function executeImportJob({ organizationId, jobId, retryFailedOnly = false }) {
  const job = await ImportJob.findOne({ where: { id: jobId, organizationId }, include: [{ model: ImportRow, as: 'rows' }] });
  if (!job) throw new AppError('Import job not found', 404, 'IMPORT_NOT_FOUND');

  const eligibleStatuses = retryFailedOnly ? ['FAILED'] : ['VALID'];
  const rowsToProcess = (job.rows || []).filter((r) => eligibleStatuses.includes(r.status));
  let imported = job.importedRows || 0;
  let failed = 0;

  for (const row of rowsToProcess) {
    try {
      if (customDomainImporter) {
        await customDomainImporter({ organizationId, importType: job.importType, payload: row.mappedPayload, idempotencyKey: row.idempotencyKey });
      }
      await row.update({ status: 'IMPORTED', errorMessage: null });
      imported += 1;
    } catch (err) {
      await row.update({ status: 'FAILED', errorMessage: err.message });
      failed += 1;
    }
  }

  const finalStatus = failed > 0 || job.invalidRows > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED';
  await job.update({ importedRows: imported, status: finalStatus });
  return job.reload({ include: [{ model: ImportRow, as: 'rows' }] });
}
