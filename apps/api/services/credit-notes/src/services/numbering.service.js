import { CreditNoteNumberSequence } from '../models/index.js';

export function getFinancialYearLabel(dateStr) {
  const date = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  const month = date.getUTCMonth() + 1;
  const year = date.getUTCFullYear();
  const startYear = month >= 4 ? year : year - 1;
  const endYearShort = String(startYear + 1).slice(-2);
  return `FY${String(startYear).slice(-2)}${endYearShort}`;
}

export class CreditNoteNumberingService {
  async getConfig(organizationId, issueDate) {
    const fy = getFinancialYearLabel(issueDate);
    let seq = await CreditNoteNumberSequence.findOne({
      where: { organization_id: organizationId, financial_year: fy }
    });
    if (!seq) {
      seq = await CreditNoteNumberSequence.create({
        organization_id: organizationId,
        financial_year: fy,
        prefix: 'CN',
        last_number: 0
      });
    }
    return seq;
  }

  async updateConfig(organizationId, { prefix }, issueDate) {
    const fy = getFinancialYearLabel(issueDate);
    const [seq] = await CreditNoteNumberSequence.findOrCreate({
      where: { organization_id: organizationId, financial_year: fy },
      defaults: { prefix, last_number: 0 }
    });
    await seq.update({ prefix });
    return seq;
  }

  /**
   * Concurrency-safe sequential credit note number allocation inside a database transaction.
   * Uses row-level locking on PostgreSQL and atomic increment.
   */
  async allocateNextNumber(organizationId, issueDate, { transaction }) {
    const fy = getFinancialYearLabel(issueDate);

    let seq = await CreditNoteNumberSequence.findOne({
      where: { organization_id: organizationId, financial_year: fy },
      transaction,
      lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
    });

    if (!seq) {
      try {
        seq = await CreditNoteNumberSequence.create(
          {
            organization_id: organizationId,
            financial_year: fy,
            prefix: 'CN',
            last_number: 0
          },
          { transaction }
        );
      } catch (_err) {
        seq = await CreditNoteNumberSequence.findOne({
          where: { organization_id: organizationId, financial_year: fy },
          transaction,
          lock: transaction.LOCK ? transaction.LOCK.UPDATE : undefined
        });
      }
    }

    const nextNum = Number(seq.last_number) + 1;
    await seq.update({ last_number: nextNum }, { transaction });

    const padded = String(nextNum).padStart(6, '0');
    return `${seq.prefix}-${fy}-${padded}`;
  }
}

export const creditNoteNumberingService = new CreditNoteNumberingService();
