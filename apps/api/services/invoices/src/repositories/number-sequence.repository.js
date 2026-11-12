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

export class InvoiceNumberSequenceRepository {
  /**
   * Concurrency-safe gap-free invoice numbering scoped per organization.
   * Assigns sequences strictly at issuance time (INV-000001).
   */
  async getNextInvoiceNumber(organizationId, customPrefix = 'INV', options = {}) {
    const { transaction } = options;

    return withOrgLock(organizationId, async () => {
      let seq = await InvoiceNumberSequence.findByPk(organizationId, {
        transaction,
        lock: transaction ? transaction.LOCK.UPDATE : undefined
      });

      if (!seq) {
        try {
          seq = await InvoiceNumberSequence.create(
            {
              organization_id: organizationId,
              prefix: customPrefix,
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

      const nextVal = (seq.last_sequence || 0) + 1;
      const prefix = (seq.prefix || customPrefix).replace(/-+$/, '');

      await seq.update(
        {
          last_sequence: nextVal,
          updated_at: new Date()
        },
        { transaction }
      );

      return `${prefix}-${String(nextVal).padStart(6, '0')}`;
    });
  }
}

export const invoiceNumberSequenceRepository = new InvoiceNumberSequenceRepository();
