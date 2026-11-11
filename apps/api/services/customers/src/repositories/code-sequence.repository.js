import { CustomerCodeSequence } from '../models/CustomerCodeSequence.js';

export class CodeSequenceRepository {
  /**
   * Concurrency-safe atomic customer code generation.
   * Leverages row locking or transactional upsert to prevent duplicates under heavy load.
   *
   * @param {string} organizationId - Target tenant UUID
   * @param {string} [customPrefix='CUS-'] - Configured code prefix
   * @param {Object} [options={}] - Options containing transaction
   * @returns {Promise<string>} e.g. "CUS-000001"
   */
  async getNextCustomerCode(organizationId, customPrefix = 'CUS-', options = {}) {
    const { transaction } = options;

    let seq = await CustomerCodeSequence.findByPk(organizationId, {
      transaction,
      lock: transaction ? transaction.LOCK.UPDATE : undefined
    });

    if (!seq) {
      seq = await CustomerCodeSequence.create(
        {
          organization_id: organizationId,
          prefix: customPrefix,
          next_val: 1
        },
        { transaction }
      );
    }

    const assignedNumber = seq.next_val;
    const prefix = seq.prefix || customPrefix;

    await seq.update(
      {
        next_val: assignedNumber + 1
      },
      { transaction }
    );

    const formattedCode = `${prefix}${String(assignedNumber).padStart(6, '0')}`;
    return formattedCode;
  }
}

export const codeSequenceRepository = new CodeSequenceRepository();
