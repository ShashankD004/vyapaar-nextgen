import { CustomerCodeSequence } from '../models/CustomerCodeSequence.js';

// Per-organization in-process mutex to serialize sequence acquisition cleanly across concurrent requests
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

export class CodeSequenceRepository {
  /**
   * Concurrency-safe atomic customer code generation.
   * Combines per-tenant serialization with database row locking to prevent duplicate codes.
   *
   * @param {string} organizationId - Target tenant UUID
   * @param {string} [customPrefix='CUS-'] - Configured code prefix
   * @param {Object} [options={}] - Options containing transaction
   * @returns {Promise<string>} e.g. "CUS-000001"
   */
  async getNextCustomerCode(organizationId, customPrefix = 'CUS-', options = {}) {
    const { transaction } = options;

    return withOrgLock(organizationId, async () => {
      let seq = await CustomerCodeSequence.findByPk(organizationId, {
        transaction,
        lock: transaction ? transaction.LOCK.UPDATE : undefined
      });

      if (!seq) {
        try {
          seq = await CustomerCodeSequence.create(
            {
              organization_id: organizationId,
              prefix: customPrefix,
              next_val: 1
            },
            { transaction }
          );
        } catch (err) {
          if (err.name === 'SequelizeUniqueConstraintError') {
            seq = await CustomerCodeSequence.findByPk(organizationId, {
              transaction,
              lock: transaction ? transaction.LOCK.UPDATE : undefined
            });
          } else {
            throw err;
          }
        }
      }

      const assignedNumber = seq.next_val;
      const prefix = seq.prefix || customPrefix;

      await seq.update(
        {
          next_val: assignedNumber + 1
        },
        { transaction }
      );

      return `${prefix}${String(assignedNumber).padStart(6, '0')}`;
    });
  }
}

export const codeSequenceRepository = new CodeSequenceRepository();
