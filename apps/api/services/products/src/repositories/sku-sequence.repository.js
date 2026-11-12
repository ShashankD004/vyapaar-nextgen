import { ProductSkuSequence } from '../models/ProductSkuSequence.js';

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

export class SkuSequenceRepository {
  /**
   * Concurrency-safe atomic SKU generation scoped per organization.
   *
   * @param {string} organizationId
   * @param {string} [customPrefix='PRD']
   * @param {Object} [options={}]
   * @returns {Promise<string>} e.g. "PRD-000001"
   */
  async getNextSku(organizationId, customPrefix = 'PRD', options = {}) {
    const { transaction } = options;

    return withOrgLock(organizationId, async () => {
      let seq = await ProductSkuSequence.findByPk(organizationId, {
        transaction,
        lock: transaction ? transaction.LOCK.UPDATE : undefined
      });

      if (!seq) {
        try {
          seq = await ProductSkuSequence.create(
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
            seq = await ProductSkuSequence.findByPk(organizationId, {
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

export const skuSequenceRepository = new SkuSequenceRepository();
