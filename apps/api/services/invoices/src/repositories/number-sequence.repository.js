import { InvoiceNumberSequence } from '../models/InvoiceNumberSequence.js';

const orgLocks = new Map();

async function withOrgLock(organizationId, fn) {
  const prev = orgLocks.get(organizationId) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => next);
  orgLocks.set(organizationId, chained);

  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (orgLocks.get(organizationId) === chained) {
      orgLocks.delete(organizationId);
    }
  }
}

export function deriveCurrentFiscalYear(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1; // 1-12
  if (month >= 4) {
    return `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
  }
  return `${year - 1}-${String(year % 100).padStart(2, '0')}`;
}

export function formatInvoiceNumber({
  prefix = 'INV',
  numberingFormat = '{PREFIX}-{SEQ}',
  paddingLength = 6,
  financialYear = null,
  sequenceNumber
}) {
  const cleanPrefix = String(prefix || 'INV').replace(/-+$/, '').toUpperCase();
  const paddedSeq = String(sequenceNumber).padStart(paddingLength || 6, '0');
  const fy = financialYear || deriveCurrentFiscalYear();
  const yyyy = String(new Date().getUTCFullYear());

  return String(numberingFormat || '{PREFIX}-{SEQ}')
    .replaceAll('{PREFIX}', cleanPrefix)
    .replaceAll('{FY}', fy)
    .replaceAll('{YYYY}', yyyy)
    .replaceAll('{SEQ}', paddedSeq);
}

export class InvoiceNumberSequenceRepository {
  async #getOrCreateSequence(organizationId, defaultPrefix = 'INV', options = {}) {
    const { transaction } = options;
    let seq = await InvoiceNumberSequence.findByPk(organizationId, {
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined
    });

    if (!seq) {
      try {
        seq = await InvoiceNumberSequence.create(
          {
            organization_id: organizationId,
            prefix: defaultPrefix,
            numbering_format: '{PREFIX}-{SEQ}',
            padding_length: 6,
            reset_policy: 'never',
            financial_year: deriveCurrentFiscalYear(),
            last_reset_period: null,
            last_sequence: 0,
            updated_at: new Date()
          },
          { transaction }
        );
      } catch (err) {
        if (err.name === 'SequelizeUniqueConstraintError') {
          seq = await InvoiceNumberSequence.findByPk(organizationId, {
            transaction,
            lock: transaction ? transaction.LOCK.UPDATE : undefined
          });
        } else {
          throw err;
        }
      }
    }
    return seq;
  }

  async getConfig(organizationId) {
    return withOrgLock(organizationId, async () => {
      const seq = await this.#getOrCreateSequence(organizationId);
      const nextPreview = formatInvoiceNumber({
        prefix: seq.prefix,
        numberingFormat: seq.numbering_format,
        paddingLength: seq.padding_length,
        financialYear: seq.financial_year,
        sequenceNumber: (seq.last_sequence || 0) + 1
      });

      return {
        organization_id: seq.organization_id,
        prefix: seq.prefix,
        numbering_format: seq.numbering_format || '{PREFIX}-{SEQ}',
        padding_length: seq.padding_length || 6,
        reset_policy: seq.reset_policy || 'never',
        financial_year: seq.financial_year || deriveCurrentFiscalYear(),
        last_sequence: seq.last_sequence || 0,
        next_number_preview: nextPreview,
        updated_at: seq.updated_at
      };
    });
  }

  async updateConfig(organizationId, payload) {
    return withOrgLock(organizationId, async () => {
      const seq = await this.#getOrCreateSequence(organizationId);
      const updates = { updated_at: new Date() };
      if (payload.prefix !== undefined) updates.prefix = payload.prefix.toUpperCase();
      if (payload.numberingFormat !== undefined) updates.numbering_format = payload.numberingFormat;
      if (payload.paddingLength !== undefined) updates.padding_length = payload.paddingLength;
      if (payload.resetPolicy !== undefined) updates.reset_policy = payload.resetPolicy;
      if (payload.financialYear !== undefined) updates.financial_year = payload.financialYear;

      await seq.update(updates);
      return this.getConfigSync(seq);
    });
  }

  getConfigSync(seq) {
    return {
      organization_id: seq.organization_id,
      prefix: seq.prefix,
      numbering_format: seq.numbering_format || '{PREFIX}-{SEQ}',
      padding_length: seq.padding_length || 6,
      reset_policy: seq.reset_policy || 'never',
      financial_year: seq.financial_year || deriveCurrentFiscalYear(),
      last_sequence: seq.last_sequence || 0,
      next_number_preview: formatInvoiceNumber({
        prefix: seq.prefix,
        numberingFormat: seq.numbering_format,
        paddingLength: seq.padding_length,
        financialYear: seq.financial_year,
        sequenceNumber: (seq.last_sequence || 0) + 1
      }),
      updated_at: seq.updated_at
    };
  }

  /**
   * Concurrency-safe gap-free invoice numbering scoped per organization.
   * Assigns sequences strictly at issuance time.
   */
  async getNextInvoiceNumber(organizationId, customPrefix = 'INV', options = {}) {
    const { transaction } = options;

    return withOrgLock(organizationId, async () => {
      const seq = await this.#getOrCreateSequence(organizationId, customPrefix, { transaction });

      let nextVal = (seq.last_sequence || 0) + 1;
      let nextResetPeriod = seq.last_reset_period;

      if (seq.reset_policy === 'financial_year') {
        const currentPeriod = seq.financial_year || deriveCurrentFiscalYear();
        if (seq.last_reset_period && seq.last_reset_period !== currentPeriod) {
          nextVal = 1;
        }
        nextResetPeriod = currentPeriod;
      } else if (seq.reset_policy === 'calendar_year') {
        const currentPeriod = String(new Date().getUTCFullYear());
        if (seq.last_reset_period && seq.last_reset_period !== currentPeriod) {
          nextVal = 1;
        }
        nextResetPeriod = currentPeriod;
      }

      await seq.update(
        {
          last_sequence: nextVal,
          last_reset_period: nextResetPeriod,
          updated_at: new Date()
        },
        { transaction }
      );

      return formatInvoiceNumber({
        prefix: seq.prefix || customPrefix,
        numberingFormat: seq.numbering_format,
        paddingLength: seq.padding_length,
        financialYear: seq.financial_year,
        sequenceNumber: nextVal
      });
    });
  }
}

export const invoiceNumberSequenceRepository = new InvoiceNumberSequenceRepository();
